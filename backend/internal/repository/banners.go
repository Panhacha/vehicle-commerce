package repository

import (
	"encoding/json"
	"strings"
)

const heroBannersSettingKey = "hero_banners"

type HeroBannerRecord struct {
	ID            string `json:"id"`
	TitleKM       string `json:"title_km"`
	TitleEN       string `json:"title_en"`
	HighlightKM   string `json:"highlight_km"`
	HighlightEN   string `json:"highlight_en"`
	DescKM        string `json:"desc_km"`
	DescEN        string `json:"desc_en"`
	CTAKM         string `json:"cta_km"`
	CTAEN         string `json:"cta_en"`
	Image         string `json:"image"`
	FilterTarget  string `json:"filter_target"` // all, suv, sedan, ev, truck, new
	Active        bool   `json:"active"`
}

func DefaultHeroBanners() []HeroBannerRecord {
	return []HeroBannerRecord{
		{
			ID:           "lineup",
			TitleKM:      "ស្វែងរករថយន្តក្នុងក្តីស្រមៃ",
			TitleEN:      "Find Your Perfect Car",
			HighlightKM:  "សម្រាប់ការធ្វើដំណើរថ្មី",
			HighlightEN:  "For Every Journey",
			DescKM:       "ទិញ-លក់ បង់រំលស់ និងប្តូររថយន្តស្តង់ដារខ្ពស់នៅសាខាភ្នំពេញ សៀមរាប និងបាត់ដំបង ជាមួយការទូទាត់ Bakong KHQR ផ្លូវការ។",
			DescEN:       "Buy, finance, or trade in certified vehicles across Phnom Penh, Siem Reap, and Battambang with verified Bakong KHQR checkout.",
			CTAKM:        "មើលរថយន្តទាំងអស់",
			CTAEN:        "Explore All Vehicles",
			Image:        "/hero-lineup-banner.jpg",
			FilterTarget: "all",
			Active:       true,
		},
		{
			ID:           "suv",
			TitleKM:      "រថយន្ត SUV ទំនើប",
			TitleEN:      "Command Every Road",
			HighlightKM:  "រឹងមាំ ផាសុកភាពខ្ពស់",
			HighlightEN:  "In Comfort & Style",
			DescKM:       "ជម្រើសរថយន្តគ្រួសារ និងដំណើរផ្សងព្រេង ធន់មាំ សន្សំសំចៃ និងអាចបង់រំលស់ប្រចាំខែបានងាយស្រួល។",
			DescEN:       "Spacious family SUVs and crossovers inspected across all branches with flexible monthly installment plans.",
			CTAKM:        "មើលប្រភេទ SUV",
			CTAEN:        "Browse SUVs",
			Image:        "/angles/suv_34.jpg",
			FilterTarget: "suv",
			Active:       true,
		},
		{
			ID:           "sedan",
			TitleKM:      "រថយន្ត Sedan ប្រណិត",
			TitleEN:      "Sleek Modern Sedans",
			HighlightKM:  "សន្សំសំចៃ ងាយស្រួលបើកបរ",
			HighlightEN:  "Built For City Life",
			DescKM:       "សាកសមសម្រាប់ការបើកបរប្រចាំថ្ងៃក្នុងទីក្រុង ជាមួយការរចនាស្អាតទាន់សម័យ និងបច្ចេកវិទ្យាសុវត្ថិភាពពេញលេញ។",
			DescEN:       "Refined design, smooth efficiency, and smart safety features tailored for everyday driving in Cambodia.",
			CTAKM:        "មើលប្រភេទ Sedan",
			CTAEN:        "Browse Sedans",
			Image:        "/angles/sedan_front.jpg",
			FilterTarget: "sedan",
			Active:       true,
		},
		{
			ID:           "ev",
			TitleKM:      "បច្ចេកវិទ្យាអនាគត",
			TitleEN:      "Drive Electric Today",
			HighlightKM:  "សន្សំសំចៃ & មិនប៉ះពាល់បរិស្ថាន",
			HighlightEN:  "Smart & Eco-Friendly",
			DescKM:       "ជម្រើសរថយន្ត EV និង Hybrid ស៊េរីថ្មី ចំណាយតិច ជិះស្ងាត់ស្រួល និងមានការធានាពីសាខាផ្លូវការ។",
			DescEN:       "Discover next-generation electric and hybrid vehicles with lower running costs and full showroom warranty.",
			CTAKM:        "មើលរថយន្ត EV & Hybrid",
			CTAEN:        "Explore EV & Hybrid",
			Image:        "/angles/suv_front.jpg",
			FilterTarget: "ev",
			Active:       true,
		},
	}
}

func (db *DB) GetHeroBanners() ([]HeroBannerRecord, error) {
	if db == nil || db.DB == nil {
		return DefaultHeroBanners(), nil
	}
	db.ensureSystemSettingsTable()

	var raw string
	err := db.QueryRow(`SELECT value FROM system_settings WHERE key = $1`, heroBannersSettingKey).Scan(&raw)
	if err != nil || strings.TrimSpace(raw) == "" {
		return DefaultHeroBanners(), nil
	}

	var items []HeroBannerRecord
	if err := json.Unmarshal([]byte(raw), &items); err != nil || len(items) == 0 {
		return DefaultHeroBanners(), nil
	}
	return items, nil
}

func (db *DB) SaveHeroBanners(items []HeroBannerRecord) ([]HeroBannerRecord, error) {
	if len(items) == 0 {
		items = DefaultHeroBanners()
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
	`, heroBannersSettingKey, string(payload))
	return items, err
}

