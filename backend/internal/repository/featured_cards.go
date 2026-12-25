package repository

import (
	"encoding/json"
	"strings"
)

const homeFeaturedCardsSettingKey = "home_featured_cards"

type HomeFeaturedCardRecord struct {
	ID       string `json:"id"`
	Brand    string `json:"brand"`
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	Image    string `json:"image"`
	LinkURL  string `json:"link_url"`
	Active   bool   `json:"active"`
}

func (db *DB) GetHomeFeaturedCards() ([]HomeFeaturedCardRecord, error) {
	if db == nil || db.DB == nil {
		return []HomeFeaturedCardRecord{}, nil
	}
	db.ensureSystemSettingsTable()

	var raw string
	err := db.QueryRow(`SELECT value FROM system_settings WHERE key = $1`, homeFeaturedCardsSettingKey).Scan(&raw)
	if err != nil || strings.TrimSpace(raw) == "" {
		return []HomeFeaturedCardRecord{}, nil
	}

	var items []HomeFeaturedCardRecord
	if err := json.Unmarshal([]byte(raw), &items); err != nil {
		return []HomeFeaturedCardRecord{}, nil
	}
	return items, nil
}

func (db *DB) SaveHomeFeaturedCards(items []HomeFeaturedCardRecord) ([]HomeFeaturedCardRecord, error) {
	if items == nil {
		items = []HomeFeaturedCardRecord{}
	}
	if db == nil || db.DB == nil {
		return items, nil
	}
	db.ensureSystemSettingsTable()

	payload, err := json.Marshal(items)
	if err != nil {
		return items, err
	}
	_, err = db.Exec(`
		INSERT INTO system_settings (key, value, updated_at)
		VALUES ($1, $2, NOW())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
	`, homeFeaturedCardsSettingKey, string(payload))
	return items, err
}

