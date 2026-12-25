package repository

import (
	"database/sql"
	"encoding/json"
	"strings"
)

const aboutMediaSettingKey = "about_banner_media"

type AboutStatItem struct {
	Value   string `json:"value"`
	LabelKM string `json:"label_km"`
	LabelEN string `json:"label_en"`
}

type AboutBannerMedia struct {
	Type     string          `json:"type"` // "image" or "video"
	URL      string          `json:"url"`
	Poster   string          `json:"poster"`
	Alt      string          `json:"alt"`
	Autoplay bool            `json:"autoplay"`
	Muted    bool            `json:"muted"`
	Loop     bool            `json:"loop"`
	Controls bool            `json:"controls"`
	Stats    []AboutStatItem `json:"stats"`
}

func DefaultAboutStats() []AboutStatItem {
	return []AboutStatItem{
		{Value: "50+", LabelKM: "ម៉ូដែលរថយន្តក្នុងស្តុក", LabelEN: "Certified Vehicles"},
		{Value: "3", LabelKM: "សាខាផ្លូវការនៅកម្ពុជា", LabelEN: "Official Showrooms"},
		{Value: "3 yrs", LabelKM: "ការធានាបច្ចេកទេស", LabelEN: "Official Warranty"},
		{Value: "24/7", LabelKM: "ការតាមដាន & គាំទ្រ", LabelEN: "Tracking & Support"},
	}
}

func DefaultAboutBannerMedia() AboutBannerMedia {
	return AboutBannerMedia{
		Type:     "image",
		URL:      "/hero-lineup-banner.jpg",
		Poster:   "",
		Alt:      "AutoCar DriveX Showroom Lineup",
		Autoplay: true,
		Muted:    true,
		Loop:     true,
		Controls: false,
		Stats:    DefaultAboutStats(),
	}
}

func (db *DB) GetAboutBannerMedia() (AboutBannerMedia, error) {
	def := DefaultAboutBannerMedia()
	if db == nil || db.DB == nil {
		return def, nil
	}
	db.ensureSystemSettingsTable()
	var raw string
	err := db.QueryRow(`SELECT value FROM system_settings WHERE key = $1`, aboutMediaSettingKey).Scan(&raw)
	if err == sql.ErrNoRows || strings.TrimSpace(raw) == "" {
		return def, nil
	}
	if err != nil {
		return def, err
	}
	var out AboutBannerMedia
	if err := json.Unmarshal([]byte(raw), &out); err != nil {
		return def, nil
	}
	if out.Type != "video" {
		out.Type = "image"
	}
	if strings.TrimSpace(out.URL) == "" {
		out.URL = def.URL
	}
	if strings.TrimSpace(out.Alt) == "" {
		out.Alt = def.Alt
	}
	if len(out.Stats) == 0 {
		out.Stats = DefaultAboutStats()
	}
	return out, nil
}

func (db *DB) SaveAboutBannerMedia(m AboutBannerMedia) (AboutBannerMedia, error) {
	if m.Type != "video" {
		m.Type = "image"
	}
	m.URL = strings.TrimSpace(m.URL)
	m.Poster = strings.TrimSpace(m.Poster)
	m.Alt = strings.TrimSpace(m.Alt)
	if m.URL == "" {
		m.URL = "/hero-lineup-banner.jpg"
	}
	if m.Alt == "" {
		m.Alt = "AutoCar DriveX Showroom Lineup"
	}
	if len(m.Stats) == 0 {
		m.Stats = DefaultAboutStats()
	} else {
		cleaned := make([]AboutStatItem, 0, len(m.Stats))
		for _, s := range m.Stats {
			val := strings.TrimSpace(s.Value)
			km := strings.TrimSpace(s.LabelKM)
			en := strings.TrimSpace(s.LabelEN)
			if val == "" && km == "" && en == "" {
				continue
			}
			cleaned = append(cleaned, AboutStatItem{
				Value:   val,
				LabelKM: km,
				LabelEN: en,
			})
		}
		if len(cleaned) == 0 {
			m.Stats = DefaultAboutStats()
		} else {
			m.Stats = cleaned
		}
	}

	db.ensureSystemSettingsTable()
	payload, err := json.Marshal(m)
	if err != nil {
		return m, err
	}
	_, err = db.Exec(`
		INSERT INTO system_settings (key, value, updated_at)
		VALUES ($1, $2, NOW())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
		aboutMediaSettingKey, string(payload))
	if err != nil {
		return m, err
	}
	return m, nil
}

