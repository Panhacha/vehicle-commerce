package repository

import (
	"encoding/json"
	"strings"
)

const testimonialsSettingKey = "home_testimonials"

type TestimonialRecord struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	RoleKM  string `json:"role_km"`
	RoleEN  string `json:"role_en"`
	QuoteKM string `json:"quote_km"`
	QuoteEN string `json:"quote_en"`
	Avatar  string `json:"avatar"`
	Rating  int    `json:"rating"`
	Active  bool   `json:"active"`
}

func DefaultTestimonials() []TestimonialRecord {
	return []TestimonialRecord{
		{
			ID:      "t-1",
			Name:    "សុខ វិបុល (Sok Vibol)",
			RoleKM:  "អតិថិជនទិញរថយន្ត • សាខាភ្នំពេញ",
			RoleEN:  "Verified Buyer • Phnom Penh HQ",
			QuoteKM: "សេវាកម្មទិញរថយន្តនៅទីនេះរហ័ស និងច្បាស់លាស់ណាស់! ខ្ញុំបានកក់ Toyota Land Cruiser តាមវេបសាយ ស្កេន Bakong KHQR ភ្លាម ប្រព័ន្ធបញ្ជាក់ការកក់ដោយស្វ័យប្រវត្តិ និងទទួលរថយន្តនៅសាខាយ៉ាងងាយស្រួល។",
			QuoteEN: "I just had the smoothest car buying experience with AutoCar DriveX! The Bakong KHQR reservation was verified instantly, the staff in Phnom Penh were super helpful, and the 2026 vehicle condition was spotless.",
			Avatar:  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300",
			Rating:  5,
			Active:  true,
		},
		{
			ID:      "t-2",
			Name:    "ចាន់ ដារ៉ា (Chan Dara)",
			RoleKM:  "អតិថិជនបង់រំលស់ • សាខាសៀមរាប",
			RoleEN:  "Financing Client • Siem Reap Branch",
			QuoteKM: "ការគណនាប្រាក់បង់រំលស់ប្រចាំខែលើវេបសាយមានភាពច្បាស់លាស់ គ្មានថ្លៃលាក់កំបាំង។ បុគ្គលិកប្រឹក្សារហ័សទាន់ចិត្ត និងអាចតាមដានស្ថានភាពការដឹកជញ្ជូនរថយន្តបានគ្រប់ពេល។",
			QuoteEN: "Their installment calculator was transparent with zero hidden fees. The Siem Reap showroom team approved my financing quickly and I could track every delivery step online.",
			Avatar:  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300",
			Rating:  5,
			Active:  true,
		},
		{
			ID:      "t-3",
			Name:    "កញ្ញា លីនដា (Linda K.)",
			RoleKM:  "អតិថិជនដោះដូររថយន្ត • សាខាបាត់ដំបង",
			RoleEN:  "Trade-In Client • Battambang Branch",
			QuoteKM: "ខ្ញុំបានវាយតម្លៃដោះដូររថយន្តចាស់យករថយន្ត EV ថ្មីចំណាយពេលត្រឹមតែ ២០ នាទីប៉ុណ្ណោះ តម្លៃយុត្តិធម៌ និងមានការធានាផ្លូវការ ៣ ឆ្នាំពេញ។",
			QuoteEN: "Trading in my old sedan for a new Hybrid SUV took barely 20 minutes with a very fair valuation and full 3-year official warranty.",
			Avatar:  "https://images.unsplash.com/photo-1573496359142-b8d87734a9a2?auto=format&fit=crop&q=80&w=300",
			Rating:  5,
			Active:  true,
		},
	}
}

func (db *DB) GetTestimonials() ([]TestimonialRecord, error) {
	if db == nil || db.DB == nil {
		return DefaultTestimonials(), nil
	}
	// Ensure system_settings table exists
	_, _ = db.Exec(`
		CREATE TABLE IF NOT EXISTS system_settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL DEFAULT '',
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);
	`)

	var raw string
	err := db.QueryRow(`SELECT value FROM system_settings WHERE key = $1`, testimonialsSettingKey).Scan(&raw)
	if err != nil || strings.TrimSpace(raw) == "" {
		return DefaultTestimonials(), nil
	}

	var items []TestimonialRecord
	if err := json.Unmarshal([]byte(raw), &items); err != nil || len(items) == 0 {
		return DefaultTestimonials(), nil
	}
	return items, nil
}

func (db *DB) SaveTestimonials(items []TestimonialRecord) error {
	if db == nil || db.DB == nil {
		return nil
	}
	_, err := db.Exec(`
		CREATE TABLE IF NOT EXISTS system_settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL DEFAULT '',
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);
	`)
	if err != nil {
		return err
	}

	payload, err := json.Marshal(items)
	if err != nil {
		return err
	}

	_, err = db.Exec(`
		INSERT INTO system_settings (key, value, updated_at)
		VALUES ($1, $2, NOW())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
	`, testimonialsSettingKey, string(payload))
	return err
}

