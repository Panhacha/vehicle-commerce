package usecase

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"vehicle-commerce/backend/internal/domain"
)

type googleTokenInfo struct {
	Aud           string `json:"aud"`
	Email         string `json:"email"`
	EmailVerified string `json:"email_verified"`
	Name          string `json:"name"`
	Picture       string `json:"picture"`
	Error         string `json:"error"`
	ErrorDesc     string `json:"error_description"`
}

func (s *Service) LoginWithGoogle(idToken string) (*domain.LoginResponse, error) {
	token := strings.TrimSpace(idToken)
	if token == "" {
		return nil, fmt.Errorf("missing Google credential")
	}
	if s.repo == nil {
		return nil, fmt.Errorf("database unavailable")
	}

	endpoint := "https://oauth2.googleapis.com/tokeninfo?id_token=" + url.QueryEscape(token)
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Get(endpoint)
	if err != nil {
		return nil, fmt.Errorf("failed to verify Google token")
	}
	defer resp.Body.Close()

	var info googleTokenInfo
	if err := json.NewDecoder(resp.Body).Decode(&info); err != nil {
		return nil, fmt.Errorf("invalid Google token response")
	}
	if resp.StatusCode != http.StatusOK || info.Error != "" {
		return nil, fmt.Errorf("invalid Google token")
	}

	if expectedClientID := strings.TrimSpace(s.cfg.GoogleClientID); expectedClientID != "" {
		if info.Aud != expectedClientID {
			return nil, fmt.Errorf("Google token audience mismatch")
		}
	}

	if strings.ToLower(strings.TrimSpace(info.EmailVerified)) != "true" {
		return nil, fmt.Errorf("Google email is not verified")
	}

	user, err := s.repo.UpsertGoogleCustomer(info.Email, info.Name, info.Picture)
	if err != nil {
		return nil, err
	}

	jwtToken, err := s.GenerateToken(user)
	if err != nil {
		return nil, err
	}

	return &domain.LoginResponse{
		Token: jwtToken,
		User:  *user,
	}, nil
}

func (s *Service) UpdateCustomerAvatar(userID, avatarURL string) error {
	if s.repo == nil {
		return fmt.Errorf("database unavailable")
	}
	return s.repo.UpdateCustomerAvatar(userID, avatarURL)
}

