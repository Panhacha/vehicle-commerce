package repository

import (
	"database/sql"
	"fmt"
	"strings"

	"vehicle-commerce/backend/internal/domain"

	"github.com/google/uuid"
)

func (db *DB) GetCustomerProfile(userID string) (*domain.CustomerProfileResponse, error) {
	db.ensureUserAvatarColumn()
	var profile domain.CustomerProfileResponse
	var branchID, address, nationalID, telegramID sql.NullString

	err := db.QueryRow(`
		SELECT u.id, u.username, COALESCE(u.email, ''), u.full_name, COALESCE(u.phone, ''),
		       COALESCE(u.avatar_url, ''), u.role, u.status, u.branch_id::text, COALESCE(c.address, ''),
		       COALESCE(c.national_id, ''), COALESCE(c.telegram_id, ''), u.created_at
		FROM users u
		LEFT JOIN customers c ON c.user_id = u.id
		WHERE u.id::text = $1
		LIMIT 1`, userID).Scan(
		&profile.ID, &profile.Username, &profile.Email, &profile.FullName, &profile.Phone,
		&profile.AvatarURL, &profile.Role, &profile.Status, &branchID, &address,
		&nationalID, &telegramID, &profile.CreatedAt,
	)
	if err != nil {
		return nil, err
	}

	if branchID.Valid {
		profile.PreferredBranchID = branchID.String
	}
	if address.Valid {
		profile.Address = address.String
	}
	if nationalID.Valid {
		profile.NationalID = nationalID.String
	}
	if telegramID.Valid {
		profile.TelegramID = telegramID.String
	}

	return &profile, nil
}

func (db *DB) UpdateCustomerAvatar(userID, avatarURL string) error {
	if db == nil || db.DB == nil {
		return fmt.Errorf("database unavailable")
	}
	db.ensureUserAvatarColumn()
	clean := strings.TrimSpace(avatarURL)
	if len(clean) > 350000 {
		return fmt.Errorf("image is too large; please pick a smaller photo")
	}
	res, err := db.Exec(`
		UPDATE users
		SET avatar_url = $2, updated_at = NOW()
		WHERE id::text = $1`, userID, clean)
	if err != nil {
		return err
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (db *DB) UpdateCustomerProfile(userID string, req *domain.UpdateCustomerProfileRequest) (*domain.CustomerProfileResponse, error) {
	cleanName := strings.TrimSpace(req.FullName)
	cleanPhone := strings.TrimSpace(req.Phone)
	cleanEmail := strings.TrimSpace(req.Email)
	cleanAddress := strings.TrimSpace(req.Address)
	cleanNationalID := strings.TrimSpace(req.NationalID)
	cleanBranchID := strings.TrimSpace(req.PreferredBranchID)

	if cleanName == "" || cleanPhone == "" {
		return nil, fmt.Errorf("full name and phone are required")
	}

	var existingID string
	err := db.QueryRow(`
		SELECT id FROM users
		WHERE id::text <> $1
		  AND (
		    REPLACE(COALESCE(phone, ''), ' ', '') = REPLACE($2, ' ', '')
		    OR ($3 <> '' AND LOWER(email) = LOWER($3))
		  )
		LIMIT 1`, userID, cleanPhone, cleanEmail).Scan(&existingID)
	if err == nil && existingID != "" {
		return nil, fmt.Errorf("phone number or email is already used by another account")
	}
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	tx, err := db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var branchParam interface{}
	if cleanBranchID != "" {
		var validBranch string
		if bErr := tx.QueryRow(`SELECT id::text FROM branches WHERE id::text = $1 AND is_active = TRUE LIMIT 1`, cleanBranchID).Scan(&validBranch); bErr == nil {
			branchParam = validBranch
		}
	}

	if cleanEmail == "" {
		_, err = tx.Exec(`
			UPDATE users
			SET full_name = $2, phone = $3, branch_id = $4::uuid, updated_at = NOW()
			WHERE id::text = $1`,
			userID, cleanName, cleanPhone, branchParam)
	} else {
		_, err = tx.Exec(`
			UPDATE users
			SET full_name = $2, phone = $3, email = $4, branch_id = $5::uuid, updated_at = NOW()
			WHERE id::text = $1`,
			userID, cleanName, cleanPhone, cleanEmail, branchParam)
	}
	if err != nil {
		return nil, fmt.Errorf("failed to update user profile: %w", err)
	}

	var custID string
	err = tx.QueryRow(`SELECT id FROM customers WHERE user_id::text = $1 LIMIT 1`, userID).Scan(&custID)
	if err == sql.ErrNoRows {
		err = tx.QueryRow(`SELECT id FROM customers WHERE REPLACE(phone, ' ', '') = REPLACE($1, ' ', '') LIMIT 1`, cleanPhone).Scan(&custID)
	}
	if err == sql.ErrNoRows {
		_, err = tx.Exec(`
			INSERT INTO customers (id, user_id, full_name, phone, email, national_id, address, created_at)
			VALUES ($1, $2::uuid, $3, $4, NULLIF($5, ''), NULLIF($6, ''), NULLIF($7, ''), NOW())`,
			uuid.New().String(), userID, cleanName, cleanPhone, cleanEmail, cleanNationalID, cleanAddress)
	} else if err == nil {
		_, err = tx.Exec(`
			UPDATE customers
			SET user_id = $2::uuid,
			    full_name = $3,
			    phone = $4,
			    email = COALESCE(NULLIF($5, ''), email),
			    national_id = $6,
			    address = $7
			WHERE id::text = $1`,
			custID, userID, cleanName, cleanPhone, cleanEmail, cleanNationalID, cleanAddress)
	}
	if err != nil {
		return nil, fmt.Errorf("failed to save customer address details: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return db.GetCustomerProfile(userID)
}

func (db *DB) UpdateUserPassword(userID, passwordHash string) error {
	res, err := db.Exec(`
		UPDATE users
		SET password_hash = $2, updated_at = NOW()
		WHERE id::text = $1`, userID, passwordHash)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (db *DB) GetCustomerOrders(userID string) ([]domain.Order, error) {
	rows, err := db.Query(`
		SELECT o.id, o.order_no, o.branch_id, b.name, o.customer_id, c.full_name, c.phone,
		       o.payment_method, o.subtotal, o.discount_amount, o.tax_amount, o.total_amount,
		       COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.order_id = o.id), 0),
		       GREATEST(o.total_amount - COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.order_id = o.id), 0), 0),
		       o.status, o.payment_status, COALESCE(o.notes, ''), o.created_at
		FROM orders o
		JOIN branches b ON o.branch_id = b.id
		JOIN customers c ON o.customer_id = c.id
		WHERE c.user_id::text = $1
		   OR (
		        REPLACE(COALESCE(c.phone, ''), ' ', '') <> ''
		        AND REPLACE(COALESCE(c.phone, ''), ' ', '') = (
		          SELECT REPLACE(COALESCE(u.phone, ''), ' ', '')
		          FROM users u WHERE u.id::text = $1
		        )
		      )
		ORDER BY o.created_at DESC
		LIMIT 50`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []domain.Order
	for rows.Next() {
		var o domain.Order
		if err := rows.Scan(
			&o.ID, &o.OrderNo, &o.BranchID, &o.BranchName, &o.CustomerID, &o.CustomerName, &o.CustomerPhone,
			&o.PaymentMethod, &o.Subtotal, &o.DiscountAmount, &o.TaxAmount, &o.TotalAmount,
			&o.PaidAmount, &o.BalanceDue, &o.Status, &o.PaymentStatus, &o.Notes, &o.CreatedAt,
		); err != nil {
			return nil, err
		}

		itemRows, itemErr := db.Query(`
			SELECT id, order_id, product_id, vehicle_item_id, item_name, unit_price, quantity, subtotal
			FROM order_items
			WHERE order_id = $1`, o.ID)
		if itemErr == nil {
			for itemRows.Next() {
				var it domain.OrderItem
				if scanErr := itemRows.Scan(&it.ID, &it.OrderID, &it.ProductID, &it.VehicleItemID, &it.ItemName, &it.UnitPrice, &it.Quantity, &it.Subtotal); scanErr == nil {
					o.Items = append(o.Items, it)
				}
			}
			itemRows.Close()
		}

		orders = append(orders, o)
	}
	return orders, nil
}

func (db *DB) GetCustomerInstallments(userID string) ([]domain.InstallmentApplication, error) {
	rows, err := db.Query(`
		SELECT ia.id, ia.order_id, COALESCE(o.order_no, ''), ia.customer_id, c.full_name,
		       ia.branch_id, b.name, ia.vehicle_price, ia.down_payment, ia.down_payment_percentage,
		       ia.loan_amount, ia.interest_rate_annual, ia.term_months, ia.monthly_installment,
		       ia.status, COALESCE(ia.reviewer_notes, ''), ia.created_at
		FROM installment_applications ia
		JOIN customers c ON ia.customer_id = c.id
		JOIN branches b ON ia.branch_id = b.id
		LEFT JOIN orders o ON ia.order_id = o.id
		WHERE c.user_id::text = $1
		   OR (
		        REPLACE(COALESCE(c.phone, ''), ' ', '') <> ''
		        AND REPLACE(COALESCE(c.phone, ''), ' ', '') = (
		          SELECT REPLACE(COALESCE(u.phone, ''), ' ', '')
		          FROM users u WHERE u.id::text = $1
		        )
		      )
		ORDER BY ia.created_at DESC
		LIMIT 30`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var apps []domain.InstallmentApplication
	for rows.Next() {
		var a domain.InstallmentApplication
		if err := rows.Scan(
			&a.ID, &a.OrderID, &a.OrderNo, &a.CustomerID, &a.CustomerName,
			&a.BranchID, &a.BranchName, &a.VehiclePrice, &a.DownPayment, &a.DownPaymentPercentage,
			&a.LoanAmount, &a.InterestRateAnnual, &a.TermMonths, &a.MonthlyInstallment,
			&a.Status, &a.ReviewerNotes, &a.CreatedAt,
		); err != nil {
			return nil, err
		}
		apps = append(apps, a)
	}
	return apps, nil
}

func (db *DB) GetCustomerInstallmentSchedules(userID string) ([]domain.InstallmentPaymentSchedule, error) {
	_, _ = db.Exec(`ALTER TABLE installment_payment_schedules ADD COLUMN IF NOT EXISTS payment_method VARCHAR(40) NOT NULL DEFAULT ''`)
	rows, err := db.Query(`
		SELECT ps.id, ps.customer_id, c.full_name, COALESCE(c.phone, ''), COALESCE(o.order_no, ''), ia.branch_id, b.name,
		       ia.term_months, ia.loan_amount,
		       ps.due_date, ps.amount, ps.status, COALESCE(ps.payment_method, ''),
		       CASE WHEN ps.status = 'PAID' OR ps.due_date >= CURRENT_DATE THEN 0
		            ELSE CURRENT_DATE - ps.due_date END,
		       ps.paid_at
		FROM installment_payment_schedules ps
		JOIN installment_applications ia ON ia.id = ps.installment_application_id
		JOIN customers c ON c.id = ps.customer_id
		LEFT JOIN orders o ON o.id = ia.order_id
		JOIN branches b ON b.id = ia.branch_id
		WHERE c.user_id::text = $1
		ORDER BY ps.due_date ASC`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := []domain.InstallmentPaymentSchedule{}
	for rows.Next() {
		var s domain.InstallmentPaymentSchedule
		if err := rows.Scan(
			&s.ID, &s.CustomerID, &s.CustomerName, &s.CustomerPhone, &s.OrderNo,
			&s.BranchID, &s.BranchName, &s.TermMonths, &s.LoanAmount,
			&s.DueDate, &s.Amount, &s.Status, &s.PaymentMethod, &s.OverdueDays, &s.PaidAt,
		); err != nil {
			return nil, err
		}
		list = append(list, s)
	}
	return list, rows.Err()
}

func (db *DB) GetCustomerTradeIns(userID string) ([]domain.TradeInRequest, error) {
	rows, err := db.Query(`
		SELECT t.id, t.customer_id, c.full_name, c.phone, t.target_vehicle_product_id,
		       COALESCE(p.name, ''), COALESCE(t.target_branch_id::text, ''), COALESCE(b.name, ''),
		       t.trade_in_type, t.current_brand, t.current_model, t.current_year, t.current_mileage,
		       COALESCE(t.condition_description, ''), COALESCE(t.customer_expected_price, 0),
		       COALESCE(t.appraised_value, 0), COALESCE(t.appraisal_notes, ''), t.status, t.created_at
		FROM trade_in_requests t
		JOIN customers c ON t.customer_id = c.id
		LEFT JOIN products p ON t.target_vehicle_product_id = p.id
		LEFT JOIN branches b ON t.target_branch_id = b.id
		WHERE c.user_id::text = $1
		   OR (
		        REPLACE(COALESCE(c.phone, ''), ' ', '') <> ''
		        AND REPLACE(COALESCE(c.phone, ''), ' ', '') = (
		          SELECT REPLACE(COALESCE(u.phone, ''), ' ', '')
		          FROM users u WHERE u.id::text = $1
		        )
		      )
		ORDER BY t.created_at DESC
		LIMIT 30`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []domain.TradeInRequest
	for rows.Next() {
		var tr domain.TradeInRequest
		if err := rows.Scan(
			&tr.ID, &tr.CustomerID, &tr.CustomerName, &tr.CustomerPhone, &tr.TargetVehicleProductID,
			&tr.TargetProductName, &tr.TargetBranchID, &tr.TargetBranchName, &tr.TradeInType,
			&tr.CurrentBrand, &tr.CurrentModel, &tr.CurrentYear, &tr.CurrentMileage,
			&tr.ConditionDescription, &tr.CustomerExpectedPrice, &tr.AppraisedValue,
			&tr.AppraisalNotes, &tr.Status, &tr.CreatedAt,
		); err != nil {
			return nil, err
		}
		list = append(list, tr)
	}
	return list, nil
}

func (db *DB) RecordAuthAuditLog(userID, action, ipAddress, userAgent string) {
	if userID == "" {
		return
	}
	_, _ = db.Exec(`
		INSERT INTO audit_logs (id, user_id, action, entity_name, entity_id, ip_address, user_agent, created_at)
		VALUES ($1, $2::uuid, $3, 'users', $4, NULLIF($5, ''), NULLIF($6, ''), NOW())`,
		uuid.New().String(), userID, action, userID, ipAddress, userAgent)
}

func (db *DB) GetAdminCustomers() ([]domain.AdminCustomerSummary, error) {
	rows, err := db.Query(`
		SELECT u.id, u.username, COALESCE(u.email, ''), u.full_name, COALESCE(u.phone, ''), COALESCE(u.avatar_url, ''),
		       u.status, COALESCE(c.address, ''), COALESCE(c.national_id, ''),
		       COALESCE(u.branch_id::text, ''), COALESCE(b.name, ''),
		       COUNT(DISTINCT o.id)::int AS total_orders,
		       COALESCE(SUM(DISTINCT o.total_amount), 0) AS total_spent,
		       (SELECT COUNT(*)::int FROM installment_applications ia
		        JOIN customers c2 ON ia.customer_id = c2.id
		        WHERE c2.user_id = u.id OR REPLACE(COALESCE(c2.phone, ''), ' ', '') = REPLACE(COALESCE(u.phone, ''), ' ', '')) AS installment_count,
		       (SELECT COUNT(*)::int FROM trade_in_requests tr
		        JOIN customers c3 ON tr.customer_id = c3.id
		        WHERE c3.user_id = u.id OR REPLACE(COALESCE(c3.phone, ''), ' ', '') = REPLACE(COALESCE(u.phone, ''), ' ', '')) AS trade_in_count,
		       MAX(o.created_at) AS last_order_at,
		       (SELECT MAX(al.created_at) FROM audit_logs al
		        WHERE al.user_id = u.id AND al.action IN ('CUSTOMER_LOGIN', 'CUSTOMER_REGISTER')) AS last_login_at,
		       u.created_at
		FROM users u
		LEFT JOIN customers c ON c.user_id = u.id
		LEFT JOIN branches b ON b.id = u.branch_id
		LEFT JOIN orders o ON o.customer_id = c.id
		WHERE u.role = 'CUSTOMER'
		GROUP BY u.id, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.status, c.address, c.national_id, u.branch_id, b.name, u.created_at
		ORDER BY u.created_at DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := []domain.AdminCustomerSummary{}
	for rows.Next() {
		var cs domain.AdminCustomerSummary
		var lastOrder, lastLogin sql.NullTime
		if err := rows.Scan(
			&cs.ID, &cs.Username, &cs.Email, &cs.FullName, &cs.Phone, &cs.AvatarURL,
			&cs.Status, &cs.Address, &cs.NationalID,
			&cs.PreferredBranchID, &cs.PreferredBranchName,
			&cs.TotalOrders, &cs.TotalSpent, &cs.InstallmentCount, &cs.TradeInCount,
			&lastOrder, &lastLogin, &cs.CreatedAt,
		); err != nil {
			return nil, err
		}
		if lastOrder.Valid {
			t := lastOrder.Time
			cs.LastOrderAt = &t
		}
		if lastLogin.Valid {
			t := lastLogin.Time
			cs.LastLoginAt = &t
		}
		list = append(list, cs)
	}
	return list, rows.Err()
}

func (db *DB) GetAdminCustomerActivity(userID string) (*domain.AdminCustomerActivityResponse, error) {
	all, err := db.GetAdminCustomers()
	if err != nil {
		return nil, err
	}
	var target *domain.AdminCustomerSummary
	for i := range all {
		if all[i].ID == userID {
			target = &all[i]
			break
		}
	}
	if target == nil {
		return nil, sql.ErrNoRows
	}

	orders, err := db.GetCustomerOrders(userID)
	if err != nil {
		orders = []domain.Order{}
	}
	installments, err := db.GetCustomerInstallments(userID)
	if err != nil {
		installments = []domain.InstallmentApplication{}
	}
	tradeIns, err := db.GetCustomerTradeIns(userID)
	if err != nil {
		tradeIns = []domain.TradeInRequest{}
	}

	logRows, err := db.Query(`
		SELECT id, action, entity_name, COALESCE(entity_id, ''), changes,
		       COALESCE(ip_address, ''), COALESCE(user_agent, ''), created_at
		FROM audit_logs
		WHERE user_id::text = $1 OR entity_id = $1
		ORDER BY created_at DESC
		LIMIT 30`, userID)
	logs := []domain.CustomerAuditEntry{}
	if err == nil {
		defer logRows.Close()
		for logRows.Next() {
			var entry domain.CustomerAuditEntry
			var rawChanges []byte
			if scanErr := logRows.Scan(
				&entry.ID, &entry.Action, &entry.EntityName, &entry.EntityID,
				&rawChanges, &entry.IPAddress, &entry.UserAgent, &entry.CreatedAt,
			); scanErr == nil {
				if len(rawChanges) > 0 {
					entry.Changes = rawChanges
				}
				logs = append(logs, entry)
			}
		}
	}

	return &domain.AdminCustomerActivityResponse{
		Profile:      *target,
		Orders:       orders,
		Installments: installments,
		TradeIns:     tradeIns,
		Logs:         logs,
	}, nil
}

func (db *DB) UpdateCustomerStatus(userID, status, actorID string) error {
	res, err := db.Exec(`
		UPDATE users SET status = $2, updated_at = NOW()
		WHERE id::text = $1 AND role = 'CUSTOMER'`, userID, status)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	_, _ = db.Exec(`
		INSERT INTO audit_logs (id, user_id, action, entity_name, entity_id, changes, created_at)
		VALUES ($1, NULLIF($2, '')::uuid, 'ADMIN_UPDATE_CUSTOMER_STATUS', 'users', $3, jsonb_build_object('status', $4::text), NOW())`,
		uuid.New().String(), actorID, userID, status)
	return nil
}

func (db *DB) AdminResetCustomerPassword(userID, passwordHash, actorID string) error {
	res, err := db.Exec(`
		UPDATE users SET password_hash = $2, updated_at = NOW()
		WHERE id::text = $1 AND role = 'CUSTOMER'`, userID, passwordHash)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	_, _ = db.Exec(`
		INSERT INTO audit_logs (id, user_id, action, entity_name, entity_id, created_at)
		VALUES ($1, NULLIF($2, '')::uuid, 'ADMIN_RESET_CUSTOMER_PASSWORD', 'users', $3, NOW())`,
		uuid.New().String(), actorID, userID)
	return nil
}

func (db *DB) DeleteAdminCustomer(userID, actorID string) error {
	res, err := db.Exec(`DELETE FROM users WHERE id::text = $1 AND role = 'CUSTOMER'`, userID)
	if err == nil {
		if affected, _ := res.RowsAffected(); affected > 0 {
			return nil
		}
	}
	return db.UpdateCustomerStatus(userID, "DISABLED", actorID)
}


