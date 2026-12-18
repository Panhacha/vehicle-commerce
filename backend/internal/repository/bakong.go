package repository

import (
	"database/sql"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
)

type BakongSettings struct {
	APIBaseURL         string `json:"api_base_url"`
	APIToken           string `json:"api_token,omitempty"`
	AccountID          string `json:"account_id"`
	AccountInformation string `json:"account_information"`
	Currency           string `json:"currency"`
	MerchantName       string `json:"merchant_name"`
	MerchantCity       string `json:"merchant_city"`
	AcquiringBank      string `json:"acquiring_bank"`
}

type BakongTransactionRecord struct {
	ID          string    `json:"id"`
	OrderID     string    `json:"order_id"`
	OrderNo     string    `json:"order_no"`
	MD5         string    `json:"md5"`
	QRString    string    `json:"qr_string"`
	Amount      float64   `json:"amount"`
	Currency    string    `json:"currency"`
	Status      string    `json:"status"` // PENDING, PAID, EXPIRED
	BakongHash  string    `json:"bakong_hash"`
	ExternalRef string    `json:"external_ref"`
	FromAccount string    `json:"from_account"`
	ExpiresAt   time.Time `json:"expires_at"`
	CreatedAt   time.Time `json:"created_at"`
}

func (db *DB) EnsureBakongTables() error {
	if db == nil || db.DB == nil {
		return nil
	}
	_, err := db.Exec(`
		CREATE TABLE IF NOT EXISTS system_settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL DEFAULT '',
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);
		CREATE TABLE IF NOT EXISTS bakong_transactions (
			id UUID PRIMARY KEY,
			order_id TEXT NOT NULL DEFAULT '',
			order_no TEXT NOT NULL DEFAULT '',
			md5 TEXT NOT NULL UNIQUE,
			qr_string TEXT NOT NULL,
			amount NUMERIC(14,2) NOT NULL DEFAULT 0,
			currency TEXT NOT NULL DEFAULT 'USD',
			status TEXT NOT NULL DEFAULT 'PENDING',
			bakong_hash TEXT NOT NULL DEFAULT '',
			external_ref TEXT NOT NULL DEFAULT '',
			from_account TEXT NOT NULL DEFAULT '',
			expires_at TIMESTAMPTZ NOT NULL,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			paid_at TIMESTAMPTZ
		);
	`)
	return err
}

func (db *DB) GetBakongSettings(defaults BakongSettings) BakongSettings {
	res := defaults
	if db == nil || db.DB == nil {
		return res
	}
	rows, err := db.Query(`
		SELECT key, value FROM system_settings
		WHERE key IN (
			'bakong_api_base_url',
			'bakong_api_token',
			'bakong_account_id',
			'bakong_account_information',
			'bakong_currency',
			'bakong_merchant_name',
			'bakong_merchant_city',
			'bakong_acquiring_bank'
		)
	`)
	if err != nil {
		return res
	}
	defer rows.Close()

	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err != nil {
			continue
		}
		v = strings.TrimSpace(v)
		if v == "" {
			continue
		}
		switch k {
		case "bakong_api_base_url":
			res.APIBaseURL = v
		case "bakong_api_token":
			res.APIToken = v
		case "bakong_account_id":
			res.AccountID = v
		case "bakong_account_information":
			res.AccountInformation = v
		case "bakong_currency":
			res.Currency = v
		case "bakong_merchant_name":
			res.MerchantName = v
		case "bakong_merchant_city":
			res.MerchantCity = v
		case "bakong_acquiring_bank":
			res.AcquiringBank = v
		}
	}
	return res
}

func (db *DB) SaveBakongSettings(input BakongSettings) error {
	if db == nil || db.DB == nil {
		return fmt.Errorf("database connection unavailable")
	}
	if err := db.EnsureBakongTables(); err != nil {
		return err
	}

	pairs := map[string]string{
		"bakong_account_id":          strings.TrimSpace(input.AccountID),
		"bakong_account_information": strings.TrimSpace(input.AccountInformation),
		"bakong_currency":            strings.TrimSpace(input.Currency),
		"bakong_merchant_name":       strings.TrimSpace(input.MerchantName),
		"bakong_merchant_city":       strings.TrimSpace(input.MerchantCity),
		"bakong_acquiring_bank":      strings.TrimSpace(input.AcquiringBank),
	}
	if strings.TrimSpace(input.APIBaseURL) != "" {
		pairs["bakong_api_base_url"] = strings.TrimSpace(input.APIBaseURL)
	}
	if strings.TrimSpace(input.APIToken) != "" {
		pairs["bakong_api_token"] = strings.TrimSpace(input.APIToken)
	}

	for k, v := range pairs {
		if _, err := db.Exec(`
			INSERT INTO system_settings (key, value, updated_at)
			VALUES ($1, $2, NOW())
			ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
		`, k, v); err != nil {
			return err
		}
	}
	return nil
}

func (db *DB) SaveBakongTransaction(rec *BakongTransactionRecord) error {
	if db == nil || db.DB == nil {
		return fmt.Errorf("database connection unavailable")
	}
	if rec.ID == "" {
		rec.ID = uuid.New().String()
	}
	_, err := db.Exec(`
		INSERT INTO bakong_transactions (id, order_id, order_no, md5, qr_string, amount, currency, status, expires_at, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
		ON CONFLICT (md5) DO NOTHING
	`, rec.ID, rec.OrderID, rec.OrderNo, rec.MD5, rec.QRString, rec.Amount, rec.Currency, rec.Status, rec.ExpiresAt)
	return err
}

func (db *DB) GetBakongTransactionByMD5(md5Hash string) (*BakongTransactionRecord, error) {
	if db == nil || db.DB == nil {
		return nil, sql.ErrNoRows
	}
	var rec BakongTransactionRecord
	err := db.QueryRow(`
		SELECT id::text, order_id, order_no, md5, qr_string, amount, currency, status, bakong_hash, external_ref, from_account, expires_at, created_at
		FROM bakong_transactions
		WHERE md5 = $1
		LIMIT 1
	`, strings.TrimSpace(md5Hash)).Scan(
		&rec.ID, &rec.OrderID, &rec.OrderNo, &rec.MD5, &rec.QRString,
		&rec.Amount, &rec.Currency, &rec.Status, &rec.BakongHash, &rec.ExternalRef,
		&rec.FromAccount, &rec.ExpiresAt, &rec.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &rec, nil
}

func (db *DB) MarkBakongTransactionPaid(md5Hash, txHash, externalRef, fromAccount string) error {
	if db == nil || db.DB == nil {
		return nil
	}
	_, err := db.Exec(`
		UPDATE bakong_transactions
		SET status = 'PAID',
		    bakong_hash = $2,
		    external_ref = $3,
		    from_account = $4,
		    paid_at = NOW()
		WHERE md5 = $1
	`, strings.TrimSpace(md5Hash), txHash, externalRef, fromAccount)
	return err
}

