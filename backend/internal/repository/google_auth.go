package repository

import (
	"fmt"
	"strings"
	"time"

	"vehicle-commerce/backend/internal/domain"

	"github.com/google/uuid"
)

func (db *DB) ensureUserAvatarColumn() {
	if db == nil || db.DB == nil {
		return
	}
	_, _ = db.Exec(`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT NOT NULL DEFAULT '';`)
}

func (db *DB) UpsertGoogleCustomer(email, fullName, avatarURL string) (*domain.User, error) {
	if db == nil || db.DB == nil {
		return nil, fmt.Errorf("database unavailable")
	}
	db.ensureUserAvatarColumn()

	cleanEmail := strings.ToLower(strings.TrimSpace(email))
	if cleanEmail == "" {
		return nil, fmt.Errorf("google email is required")
	}
	cleanName := strings.TrimSpace(fullName)
	if cleanName == "" {
		parts := strings.Split(cleanEmail, "@")
		cleanName = parts[0]
	}
	cleanAvatar := strings.TrimSpace(avatarURL)

	var u domain.User
	err := db.QueryRow(`
		SELECT id, branch_id, username, email, COALESCE(full_name, ''), COALESCE(phone, ''), COALESCE(avatar_url, ''), role, status, created_at
		FROM users
		WHERE LOWER(email) = $1
		LIMIT 1
	`, cleanEmail).Scan(&u.ID, &u.BranchID, &u.Username, &u.Email, &u.FullName, &u.Phone, &u.AvatarURL, &u.Role, &u.Status, &u.CreatedAt)

	if err == nil {
		// Update avatar URL from Google (and fill empty name) if changed
		if cleanAvatar != "" {
			_, _ = db.Exec(`UPDATE users SET avatar_url = $2, updated_at = NOW() WHERE id = $1`, u.ID, cleanAvatar)
			u.AvatarURL = cleanAvatar
		}
		if strings.TrimSpace(u.FullName) == "" && cleanName != "" {
			_, _ = db.Exec(`UPDATE users SET full_name = $2, updated_at = NOW() WHERE id = $1`, u.ID, cleanName)
			u.FullName = cleanName
		}
		if u.Status == "DISABLED" {
			return nil, fmt.Errorf("account is disabled")
		}
		return &u, nil
	}

	// Create new customer account using Google profile info
	newID := uuid.New().String()
	baseUsername := strings.Split(cleanEmail, "@")[0]
	username := fmt.Sprintf("%s_%s", baseUsername, newID[:6])
	now := time.Now()

	_, err = db.Exec(`
		INSERT INTO users (id, username, email, password_hash, full_name, phone, avatar_url, role, status, created_at, updated_at)
		VALUES ($1, $2, $3, '', $4, '', $5, 'CUSTOMER', 'ACTIVE', $6, $6)
	`, newID, username, cleanEmail, cleanName, cleanAvatar, now)
	if err != nil {
		return nil, fmt.Errorf("failed to create google customer: %w", err)
	}

	return &domain.User{
		ID:        newID,
		Username:  username,
		Email:     cleanEmail,
		FullName:  cleanName,
		Phone:     "",
		AvatarURL: cleanAvatar,
		Role:      domain.RoleCustomer,
		Status:    "ACTIVE",
		CreatedAt: now,
	}, nil
}

