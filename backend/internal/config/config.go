package config

import (
	"os"
	"path/filepath"

	"github.com/joho/godotenv"
)

type Config struct {
	Port           string
	DatabaseURL    string
	DBHost         string
	DBPort         string
	DBUser         string
	DBPassword     string
	DBName         string
	DBSSLMode      string
	JWTSecret      string
	TelegramToken      string
	TelegramChatID     string
	FrontendURL        string
	BakongAPIBaseURL   string
	BakongAPIToken     string
	BakongAccountID    string
	BakongAccountInfo  string
	BakongCurrency     string
	BakongMerchantName string
	BakongMerchantCity string
	SMTPHost           string
	SMTPPort           string
	SMTPUser           string
	SMTPPass           string
	SMTPFrom           string
	BrevoAPIKey        string
	BrevoSenderEmail   string
	GoogleClientID     string
}

func LoadConfig() *Config {
	// Try loading .env from current directory, relative paths, or exe path
	_ = godotenv.Load(".env")
	_ = godotenv.Load("backend/.env")
	if exe, err := os.Executable(); err == nil {
		_ = godotenv.Load(filepath.Join(filepath.Dir(exe), ".env"))
	}
	_ = godotenv.Load("D:/Project/vehicle-commerce/backend/.env")

	getEnv := func(key, fallback string) string {
		if val := os.Getenv(key); val != "" {
			return val
		}
		return fallback
	}

	return &Config{
		Port:           getEnv("PORT", "8080"),
		DatabaseURL:    getEnv("DATABASE_URL", ""),
		DBHost:         getEnv("DB_HOST", "localhost"),
		DBPort:         getEnv("DB_PORT", "5432"),
		DBUser:         getEnv("DB_USER", "postgres"),
		DBPassword:     getEnv("DB_PASSWORD", ""),
		DBName:         getEnv("DB_NAME", "postgres"),
		DBSSLMode:      getEnv("DB_SSLMODE", "require"),
		JWTSecret:      getEnv("JWT_SECRET", ""),
		TelegramToken:      getEnv("TELEGRAM_BOT_TOKEN", ""),
		TelegramChatID:     getEnv("TELEGRAM_ALERT_CHAT_ID", ""),
		FrontendURL:        getEnv("FRONTEND_URL", "http://localhost:3000"),
		BakongAPIBaseURL:   getEnv("BAKONG_API_BASE_URL", "https://api-bakong.nbc.gov.kh"),
		BakongAPIToken:     getEnv("BAKONG_API_TOKEN", ""),
		BakongAccountID:    getEnv("BAKONG_ACCOUNT_ID", ""),
		BakongAccountInfo:  getEnv("BAKONG_ACCOUNT_INFORMATION", ""),
		BakongCurrency:     getEnv("BAKONG_CURRENCY", "USD"),
		BakongMerchantName: getEnv("BAKONG_MERCHANT_NAME", "AUTOCAR DRIVEX"),
		BakongMerchantCity: getEnv("BAKONG_MERCHANT_CITY", "Phnom Penh"),
		SMTPHost:           getEnv("SMTP_HOST", "smtp.gmail.com"),
		SMTPPort:           getEnv("SMTP_PORT", "587"),
		SMTPUser:           getEnv("SMTP_USER", ""),
		SMTPPass:           getEnv("SMTP_PASS", ""),
		SMTPFrom:           getEnv("SMTP_FROM", getEnv("SMTP_USER", "")),
		BrevoAPIKey:        getEnv("BREVO_API_KEY", ""),
		BrevoSenderEmail:   getEnv("BREVO_SENDER_EMAIL", getEnv("SMTP_FROM", getEnv("SMTP_USER", ""))),
		GoogleClientID:     getEnv("GOOGLE_CLIENT_ID", ""),
	}
}
