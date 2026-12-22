package repository

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"strings"

	"vehicle-commerce/backend/internal/domain"

	"github.com/google/uuid"
)

func (db *DB) GetAdminProductsMetrics(branchID string) ([]domain.AdminProductMetric, error) {
	rows, err := db.Query(`
		WITH stock_agg AS (
			SELECT s.product_id,
			       SUM(s.qty)::int AS total_stock,
			       SUM(s.rsv)::int AS reserved_stock,
			       SUM(GREATEST(s.qty - s.rsv, 0))::int AS available_stock
			FROM (
				SELECT bi.product_id, bi.quantity AS qty, bi.reserved_qty AS rsv
				FROM branch_inventory bi
				WHERE ($1 = '' OR bi.branch_id::text = $1)
				UNION ALL
				SELECT vi.product_id,
				       COUNT(*)::int AS qty,
				       COUNT(*) FILTER (WHERE vi.status = 'RESERVED')::int AS rsv
				FROM vehicle_items vi
				WHERE vi.status <> 'SOLD'
				  AND ($1 = '' OR vi.branch_id::text = $1)
				GROUP BY vi.product_id
			) s
			GROUP BY s.product_id
		),
		sales_agg AS (
			SELECT oi.product_id,
			       COALESCE(SUM(oi.quantity), 0)::int AS total_sold,
			       COALESCE(SUM(oi.subtotal), 0) AS total_revenue,
			       MAX(o.created_at) AS last_sold_at
			FROM order_items oi
			JOIN orders o ON o.id = oi.order_id
			WHERE o.status <> 'CANCELLED'
			  AND ($1 = '' OR o.branch_id::text = $1)
			GROUP BY oi.product_id
		)
		SELECT p.id, p.category_id, c.name, c.type, p.sku, p.name, p.brand, p.model, COALESCE(p.year, 2026),
		       p.base_price, p.condition, COALESCE(p.description, ''), p.images, p.specs, p.is_active,
		       COALESCE(st.total_stock, 0), COALESCE(st.available_stock, 0), COALESCE(st.reserved_stock, 0),
		       COALESCE(sa.total_sold, 0), COALESCE(sa.total_revenue, 0), sa.last_sold_at, p.created_at
		FROM products p
		JOIN categories c ON c.id = p.category_id
		LEFT JOIN stock_agg st ON st.product_id = p.id
		LEFT JOIN sales_agg sa ON sa.product_id = p.id
		ORDER BY COALESCE(sa.total_sold, 0) DESC, p.created_at DESC`, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := []domain.AdminProductMetric{}
	for rows.Next() {
		var item domain.AdminProductMetric
		var lastSold sql.NullTime
		if err := rows.Scan(
			&item.ID, &item.CategoryID, &item.CategoryName, &item.CategoryType,
			&item.SKU, &item.Name, &item.Brand, &item.Model, &item.Year,
			&item.BasePrice, &item.Condition, &item.Description, &item.Images, &item.Specs, &item.IsActive,
			&item.TotalStock, &item.AvailableStock, &item.ReservedStock,
			&item.TotalSold, &item.TotalRevenue, &lastSold, &item.CreatedAt,
		); err != nil {
			return nil, err
		}
		if lastSold.Valid {
			t := lastSold.Time
			item.LastSoldAt = &t
		}
		list = append(list, item)
	}
	return list, rows.Err()
}

func (db *DB) CreateAdminProduct(req *domain.AdminUpsertProductRequest, actorID string) (*domain.Product, error) {
	id := uuid.New().String()
	year := req.Year
	if year <= 0 {
		year = 2026
	}
	cond := strings.TrimSpace(req.Condition)
	if cond == "" {
		cond = "NEW"
	}
	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	imgs := req.Images
	if len(imgs) == 0 {
		imgs = []string{"/angles/suv_34.jpg"}
	}
	imgJSON, _ := json.Marshal(imgs)
	specs := req.Specs
	if specs == nil {
		specs = map[string]interface{}{}
	}
	specsJSON, _ := json.Marshal(specs)

	_, err := db.Exec(`
		INSERT INTO products (id, category_id, sku, name, brand, model, year, base_price, condition, description, images, specs, is_active, created_at, updated_at)
		VALUES ($1, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13, NOW(), NOW())`,
		id, req.CategoryID, strings.TrimSpace(req.SKU), strings.TrimSpace(req.Name),
		strings.TrimSpace(req.Brand), strings.TrimSpace(req.Model), year, req.BasePrice,
		cond, strings.TrimSpace(req.Description), string(imgJSON), string(specsJSON), isActive)
	if err != nil {
		return nil, fmt.Errorf("failed to create product: %w", err)
	}

	_, _ = db.Exec(`
		INSERT INTO audit_logs (id, user_id, action, entity_name, entity_id, changes, created_at)
		VALUES ($1, NULLIF($2, '')::uuid, 'ADMIN_CREATE_PRODUCT', 'products', $3, jsonb_build_object('name', $4::text, 'sku', $5::text), NOW())`,
		uuid.New().String(), actorID, id, strings.TrimSpace(req.Name), strings.TrimSpace(req.SKU))

	return db.GetProductByID(id)
}

func (db *DB) UpdateAdminProduct(id string, req *domain.AdminUpsertProductRequest, actorID string) error {
	year := req.Year
	if year <= 0 {
		year = 2026
	}
	cond := strings.TrimSpace(req.Condition)
	if cond == "" {
		cond = "NEW"
	}
	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	imgs := req.Images
	if len(imgs) == 0 {
		imgs = []string{"/angles/suv_34.jpg"}
	}
	imgJSON, _ := json.Marshal(imgs)
	specs := req.Specs
	if specs == nil {
		specs = map[string]interface{}{}
	}
	specsJSON, _ := json.Marshal(specs)

	res, err := db.Exec(`
		UPDATE products
		SET category_id = $2::uuid,
		    sku = $3,
		    name = $4,
		    brand = $5,
		    model = $6,
		    year = $7,
		    base_price = $8,
		    condition = $9,
		    description = $10,
		    images = $11::jsonb,
		    specs = CASE WHEN $12::text <> '{}' THEN $12::jsonb ELSE specs END,
		    is_active = $13,
		    updated_at = NOW()
		WHERE id::text = $1`,
		id, req.CategoryID, strings.TrimSpace(req.SKU), strings.TrimSpace(req.Name),
		strings.TrimSpace(req.Brand), strings.TrimSpace(req.Model), year, req.BasePrice,
		cond, strings.TrimSpace(req.Description), string(imgJSON), string(specsJSON), isActive)
	if err != nil {
		return fmt.Errorf("failed to update product: %w", err)
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}

	_, _ = db.Exec(`
		INSERT INTO audit_logs (id, user_id, action, entity_name, entity_id, changes, created_at)
		VALUES ($1, NULLIF($2, '')::uuid, 'ADMIN_UPDATE_PRODUCT', 'products', $3, jsonb_build_object('name', $4::text, 'price', $5::numeric), NOW())`,
		uuid.New().String(), actorID, id, strings.TrimSpace(req.Name), req.BasePrice)

	return nil
}

func (db *DB) ToggleAdminProductStatus(id string, isActive bool, actorID string) error {
	res, err := db.Exec(`UPDATE products SET is_active = $2, updated_at = NOW() WHERE id::text = $1`, id, isActive)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	_, _ = db.Exec(`
		INSERT INTO audit_logs (id, user_id, action, entity_name, entity_id, changes, created_at)
		VALUES ($1, NULLIF($2, '')::uuid, 'ADMIN_TOGGLE_PRODUCT_STATUS', 'products', $3, jsonb_build_object('is_active', $4::boolean), NOW())`,
		uuid.New().String(), actorID, id, isActive)
	return nil
}

func (db *DB) DeleteAdminProduct(id, actorID string) (bool, error) {
	res, err := db.Exec(`DELETE FROM products WHERE id::text = $1`, id)
	if err == nil {
		if affected, _ := res.RowsAffected(); affected > 0 {
			return false, nil // permanently deleted
		}
	}
	// If referenced in orders/vehicle_items/inventory, archive safely by hiding it
	if err := db.ToggleAdminProductStatus(id, false, actorID); err != nil {
		return false, err
	}
	return true, nil // safely archived (hidden from storefront)
}

