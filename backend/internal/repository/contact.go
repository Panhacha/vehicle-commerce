package repository

import (
	"encoding/json"
	"fmt"
	"strings"
	"time"
)

const (
	contactInfoSettingKey     = "contact_page_info"
	contactMessagesSettingKey = "contact_messages"
)

type ContactShowroom struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	City    string `json:"city"`
	Address string `json:"address"`
	Phone   string `json:"phone"`
}

type ContactPageInfo struct {
	EyebrowKM   string            `json:"eyebrow_km"`
	EyebrowEN   string            `json:"eyebrow_en"`
	TitleKM     string            `json:"title_km"`
	TitleEN     string            `json:"title_en"`
	SubtitleKM  string            `json:"subtitle_km"`
	SubtitleEN  string            `json:"subtitle_en"`
	Hotline     string            `json:"hotline"`
	HotlineSubKM string           `json:"hotline_sub_km"`
	HotlineSubEN string           `json:"hotline_sub_en"`
	TelegramHandle string         `json:"telegram_handle"`
	TelegramURL    string         `json:"telegram_url"`
	TelegramSubKM  string         `json:"telegram_sub_km"`
	TelegramSubEN  string         `json:"telegram_sub_en"`
	Email       string            `json:"email"`
	EmailSubKM  string            `json:"email_sub_km"`
	EmailSubEN  string            `json:"email_sub_en"`
	HoursKM     string            `json:"hours_km"`
	HoursEN     string            `json:"hours_en"`
	HoursSubKM  string            `json:"hours_sub_km"`
	HoursSubEN  string            `json:"hours_sub_en"`
	Showrooms   []ContactShowroom `json:"showrooms"`
}

type ContactMessage struct {
	ID           string `json:"id"`
	AccountID    string `json:"account_id,omitempty"`
	AccountName  string `json:"account_name,omitempty"`
	AccountEmail string `json:"account_email,omitempty"`
	Name         string `json:"name"`
	Phone        string `json:"phone"`
	Email        string `json:"email"`
	BranchName   string `json:"branch_name"`
	Topic        string `json:"topic"`
	Message      string `json:"message"`
	Status       string `json:"status"` // NEW, READ, RESOLVED
	CreatedAt    string `json:"created_at"`
}

func DefaultContactPageInfo() ContactPageInfo {
	return ContactPageInfo{
		EyebrowKM:      "ទំនាក់ទំនង",
		EyebrowEN:      "CONTACT US",
		TitleKM:        "យើងរង់ចាំជួយអ្នក",
		TitleEN:        "We’re here to help.",
		SubtitleKM:     "មានសំណួរអំពីរថយន្ត ការបង់រំលស់ ការដោះដូរ ឬចង់ណាត់ជួបមើលរថយន្តផ្ទាល់? ផ្ញើសារមកយើងបានគ្រប់ពេល។",
		SubtitleEN:     "Questions about a vehicle, financing, trade-in, or scheduling a showroom visit? Send us a message anytime.",
		Hotline:        "+855 23 888 999",
		HotlineSubKM:   "ឆ្លើយតបរហ័ស 8:00 AM – 6:30 PM",
		HotlineSubEN:   "Fast response 8:00 AM – 6:30 PM",
		TelegramHandle: "@autocardrivex",
		TelegramURL:    "https://t.me/autocardrivex",
		TelegramSubKM:  "ជជែកផ្ទាល់ជាមួយក្រុមការងារលក់",
		TelegramSubEN:  "Chat directly with our sales team",
		Email:          "support@autocardrivex.com",
		EmailSubKM:     "សម្រាប់សំណួរទូទៅ & ភាពជាដៃគូ",
		EmailSubEN:     "General inquiries & partnerships",
		HoursKM:        "ច័ន្ទ – អាទិត្យ • 8:00 – 18:30",
		HoursEN:        "Mon – Sun • 8:00 AM – 6:30 PM",
		HoursSubKM:     "បើកបម្រើជារៀងរាល់ថ្ងៃ",
		HoursSubEN:     "Open 7 days a week",
		Showrooms: []ContactShowroom{
			{
				ID:      "br-pp",
				Name:    "Phnom Penh Main Showroom (HQ)",
				City:    "Phnom Penh",
				Address: "Preah Monivong Blvd, Boeng Keng Kang, Phnom Penh",
				Phone:   "+855 23 888 999",
			},
			{
				ID:      "br-sr",
				Name:    "Siem Reap Heritage Branch",
				City:    "Siem Reap",
				Address: "Charles De Gaulle Blvd, Siem Reap",
				Phone:   "+855 63 777 888",
			},
			{
				ID:      "br-btb",
				Name:    "Battambang Regional Branch",
				City:    "Battambang",
				Address: "National Road 5, Battambang City",
				Phone:   "+855 53 666 777",
			},
		},
	}
}

func (db *DB) ensureSystemSettingsTable() {
	if db == nil || db.DB == nil {
		return
	}
	_, _ = db.Exec(`
		CREATE TABLE IF NOT EXISTS system_settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL DEFAULT '',
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);
	`)
}

func (db *DB) GetContactPageInfo() (ContactPageInfo, error) {
	if db == nil || db.DB == nil {
		return DefaultContactPageInfo(), nil
	}
	db.ensureSystemSettingsTable()

	var raw string
	err := db.QueryRow(`SELECT value FROM system_settings WHERE key = $1`, contactInfoSettingKey).Scan(&raw)
	if err != nil || strings.TrimSpace(raw) == "" {
		return DefaultContactPageInfo(), nil
	}

	var info ContactPageInfo
	if err := json.Unmarshal([]byte(raw), &info); err != nil {
		return DefaultContactPageInfo(), nil
	}
	if len(info.Showrooms) == 0 {
		info.Showrooms = DefaultContactPageInfo().Showrooms
	}
	return info, nil
}

func (db *DB) SaveContactPageInfo(info ContactPageInfo) (ContactPageInfo, error) {
	if strings.TrimSpace(info.TelegramHandle) != "" && strings.TrimSpace(info.TelegramURL) == "" {
		handle := strings.TrimPrefix(strings.TrimSpace(info.TelegramHandle), "@")
		info.TelegramURL = "https://t.me/" + handle
	}
	if db == nil || db.DB == nil {
		return info, nil
	}
	db.ensureSystemSettingsTable()

	payload, err := json.Marshal(info)
	if err != nil {
		return info, err
	}
	_, err = db.Exec(`
		INSERT INTO system_settings (key, value, updated_at)
		VALUES ($1, $2, NOW())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
	`, contactInfoSettingKey, string(payload))
	return info, err
}

func (db *DB) GetContactMessages() ([]ContactMessage, error) {
	if db == nil || db.DB == nil {
		return []ContactMessage{}, nil
	}
	db.ensureSystemSettingsTable()

	var raw string
	err := db.QueryRow(`SELECT value FROM system_settings WHERE key = $1`, contactMessagesSettingKey).Scan(&raw)
	if err != nil || strings.TrimSpace(raw) == "" {
		return []ContactMessage{}, nil
	}

	var items []ContactMessage
	if err := json.Unmarshal([]byte(raw), &items); err != nil {
		return []ContactMessage{}, nil
	}
	return items, nil
}

func (db *DB) SaveContactMessages(items []ContactMessage) error {
	if db == nil || db.DB == nil {
		return nil
	}
	db.ensureSystemSettingsTable()
	if len(items) > 200 {
		items = items[:200]
	}
	payload, err := json.Marshal(items)
	if err != nil {
		return err
	}
	_, err = db.Exec(`
		INSERT INTO system_settings (key, value, updated_at)
		VALUES ($1, $2, NOW())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
	`, contactMessagesSettingKey, string(payload))
	return err
}

func (db *DB) AddContactMessage(msg ContactMessage) (ContactMessage, error) {
	msg.Name = strings.TrimSpace(msg.Name)
	msg.Phone = strings.TrimSpace(msg.Phone)
	msg.Message = strings.TrimSpace(msg.Message)
	if msg.Name == "" || msg.Phone == "" || msg.Message == "" {
		return msg, fmt.Errorf("name, phone, and message are required")
	}
	msg.ID = fmt.Sprintf("MSG-%d", time.Now().UnixMilli())
	msg.Status = "NEW"
	msg.CreatedAt = time.Now().UTC().Format(time.RFC3339)

	items, _ := db.GetContactMessages()
	updated := append([]ContactMessage{msg}, items...)
	if err := db.SaveContactMessages(updated); err != nil {
		return msg, err
	}
	return msg, nil
}

