package repository

import (
	"crypto/subtle"
	"fmt"
	"strings"
	"time"
)

func (db *DB) ensurePasswordResetTable() {
	if db == nil || db.DB == nil {
		return
	}
	_, _ = db.Exec(`
		CREATE TABLE IF NOT EXISTS password_reset_otps (
			email TEXT PRIMARY KEY,
			otp_hash TEXT NOT NULL,
			expires_at TIMESTAMPTZ NOT NULL,
			attempts INT NOT NULL DEFAULT 0,
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);
	`)
}

func (db *DB) FindCustomerByEmail(email string) (id string, fullName string, err error) {
	if db == nil || db.DB == nil {
		return "", "", fmt.Errorf("database unavailable")
	}
	clean := strings.ToLower(strings.TrimSpace(email))
	if clean == "" {
		return "", "", fmt.Errorf("email is required")
	}
	err = db.QueryRow(`
		SELECT id, COALESCE(full_name, '')
		FROM users
		WHERE LOWER(email) = $1
		LIMIT 1
	`, clean).Scan(&id, &fullName)
	return id, fullName, err
}

func (db *DB) SavePasswordResetOTP(email, otpHash string, expiresAt time.Time) error {
	if db == nil || db.DB == nil {
		return fmt.Errorf("database unavailable")
	}
	db.ensurePasswordResetTable()
	clean := strings.ToLower(strings.TrimSpace(email))
	_, err := db.Exec(`
		INSERT INTO password_reset_otps (email, otp_hash, expires_at, attempts, updated_at)
		VALUES ($1, $2, $3, 0, NOW())
		ON CONFLICT (email) DO UPDATE
		SET otp_hash = EXCLUDED.otp_hash,
		    expires_at = EXCLUDED.expires_at,
		    attempts = 0,
		    updated_at = NOW();
	`, clean, otpHash, expiresAt)
	return err
}

func (db *DB) VerifyAndConsumePasswordResetOTP(email, otpHash, newPasswordHash string) error {
	if db == nil || db.DB == nil {
		return fmt.Errorf("database unavailable")
	}
	db.ensurePasswordResetTable()
	clean := strings.ToLower(strings.TrimSpace(email))

	var storedHash string
	var expiresAt time.Time
	var attempts int
	err := db.QueryRow(`
		SELECT otp_hash, expires_at, attempts
		FROM password_reset_otps
		WHERE email = $1
	`, clean).Scan(&storedHash, &expiresAt, &attempts)
	if err != nil {
		return fmt.Errorf("invalid or expired OTP code")
	}

	if time.Now().After(expiresAt) {
		_, _ = db.Exec(`DELETE FROM password_reset_otps WHERE email = $1`, clean)
		return fmt.Errorf("OTP code has expired. Please request a new code")
	}

	if attempts >= 5 {
		_, _ = db.Exec(`DELETE FROM password_reset_otps WHERE email = $1`, clean)
		return fmt.Errorf("too many invalid attempts. Please request a new code")
	}

	if subtle.ConstantTimeCompare([]byte(storedHash), []byte(otpHash)) != 1 {
		_, _ = db.Exec(`UPDATE password_reset_otps SET attempts = attempts + 1, updated_at = NOW() WHERE email = $1`, clean)
		return fmt.Errorf("incorrect OTP code")
	}

	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	res, err := tx.Exec(`
		UPDATE users
		SET password_hash = $2, updated_at = NOW()
		WHERE LOWER(email) = $1
	`, clean, newPasswordHash)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return fmt.Errorf("account not found")
	}

	if _, err := tx.Exec(`DELETE FROM password_reset_otps WHERE email = $1`, clean); err != nil {
		return err
	}
	return tx.Commit()
}

