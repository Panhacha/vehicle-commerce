package usecase

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"math/big"
	"net/smtp"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

func hashResetOTP(email, otp string) string {
	sum := sha256.Sum256([]byte(strings.ToLower(strings.TrimSpace(email)) + ":" + strings.TrimSpace(otp)))
	return hex.EncodeToString(sum[:])
}

func generateSixDigitOTP() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()+100000), nil
}

func (s *Service) RequestPasswordResetOTP(email string) error {
	clean := strings.ToLower(strings.TrimSpace(email))
	if clean == "" || !strings.Contains(clean, "@") {
		return fmt.Errorf("please enter a valid email address")
	}
	if s.repo == nil {
		return fmt.Errorf("database unavailable")
	}

	if strings.TrimSpace(s.cfg.SMTPUser) == "" || strings.TrimSpace(s.cfg.SMTPPass) == "" {
		return fmt.Errorf("email service is not configured yet (missing SMTP_USER / SMTP_PASS)")
	}

	_, fullName, err := s.repo.FindCustomerByEmail(clean)
	if err != nil {
		return fmt.Errorf("no account found with this email address")
	}

	otp, err := generateSixDigitOTP()
	if err != nil {
		return fmt.Errorf("failed to generate OTP")
	}

	expiresAt := time.Now().Add(10 * time.Minute)
	if err := s.repo.SavePasswordResetOTP(clean, hashResetOTP(clean, otp), expiresAt); err != nil {
		return fmt.Errorf("failed to store OTP")
	}

	if err := s.sendOTPEmail(clean, fullName, otp); err != nil {
		return fmt.Errorf("failed to send OTP email: %w", err)
	}
	return nil
}

func (s *Service) ConfirmPasswordResetOTP(email, otp, newPassword string) error {
	clean := strings.ToLower(strings.TrimSpace(email))
	code := strings.TrimSpace(otp)
	pw := strings.TrimSpace(newPassword)

	if clean == "" || !strings.Contains(clean, "@") {
		return fmt.Errorf("please enter a valid email address")
	}
	if len(code) != 6 {
		return fmt.Errorf("please enter the 6-digit OTP code")
	}
	if len(pw) < 6 {
		return fmt.Errorf("new password must be at least 6 characters")
	}

	hashBytes, err := bcrypt.GenerateFromPassword([]byte(pw), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash new password")
	}

	return s.repo.VerifyAndConsumePasswordResetOTP(clean, hashResetOTP(clean, code), string(hashBytes))
}

func (s *Service) sendOTPEmail(to, fullName, otp string) error {
	host := strings.TrimSpace(s.cfg.SMTPHost)
	if host == "" {
		host = "smtp.gmail.com"
	}
	port := strings.TrimSpace(s.cfg.SMTPPort)
	if port == "" {
		port = "587"
	}
	user := strings.TrimSpace(s.cfg.SMTPUser)
	pass := strings.TrimSpace(s.cfg.SMTPPass)
	from := strings.TrimSpace(s.cfg.SMTPFrom)
	if from == "" {
		from = user
	}

	displayName := strings.TrimSpace(fullName)
	if displayName == "" {
		displayName = "Customer"
	}

	subject := "Your AutoCar DriveX Password Reset OTP"
	body := fmt.Sprintf(
		"From: AutoCar DriveX <%s>\r\n"+
			"To: %s\r\n"+
			"Subject: %s\r\n"+
			"MIME-Version: 1.0\r\n"+
			"Content-Type: text/html; charset=\"UTF-8\"\r\n\r\n"+
			"<div style=\"font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;\">"+
			"<h2 style=\"margin:0 0 8px;color:#111827;\">Password Reset Code</h2>"+
			"<p style=\"color:#4b5563;font-size:14px;\">Hello %s,</p>"+
			"<p style=\"color:#4b5563;font-size:14px;\">Use the 6-digit OTP code below to reset your AutoCar DriveX password. This code expires in <strong>10 minutes</strong>.</p>"+
			"<div style=\"margin:24px 0;padding:16px;text-align:center;background:#f3f4f6;border-radius:12px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#111827;\">%s</div>"+
			"<p style=\"color:#6b7280;font-size:12px;\">If you did not request a password reset, you can safely ignore this email.</p>"+
			"</div>",
		from, to, subject, displayName, otp,
	)

	auth := smtp.PlainAuth("", user, pass, host)
	return smtp.SendMail(host+":"+port, auth, from, []string{to}, []byte(body))
}

