package usecase

import (
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"vehicle-commerce/backend/internal/bakong"
	"vehicle-commerce/backend/internal/repository"
)

type BakongStatusSummary struct {
	Configured         bool   `json:"configured"`
	TokenConfigured    bool   `json:"token_configured"`
	TokenPreview       string `json:"token_preview"`
	TokenExpiresAt     string `json:"token_expires_at,omitempty"`
	APIBaseURL         string `json:"api_base_url"`
	AccountID          string `json:"account_id"`
	AccountInformation string `json:"account_information"`
	Currency           string `json:"currency"`
	MerchantName       string `json:"merchant_name"`
	MerchantCity       string `json:"merchant_city"`
	AcquiringBank      string `json:"acquiring_bank"`
}

type GenerateKHQRPayload struct {
	OrderID      string  `json:"order_id"`
	OrderNo      string  `json:"order_no"`
	Amount       float64 `json:"amount"`
	Currency     string  `json:"currency"`
	MobileNumber string  `json:"mobile_number"`
}

type GenerateKHQRResponse struct {
	Configured   bool    `json:"configured"`
	QR           string  `json:"qr"`
	MD5          string  `json:"md5"`
	Amount       float64 `json:"amount"`
	Currency     string  `json:"currency"`
	AccountID    string  `json:"account_id"`
	MerchantName string  `json:"merchant_name"`
	ExpiresAt    int64   `json:"expires_at"`
}

type CheckBakongPaymentResponse struct {
	Paid        bool                         `json:"paid"`
	Status      string                       `json:"status"`
	Message     string                       `json:"message"`
	ErrorCode   *int                         `json:"error_code,omitempty"`
	Transaction *bakong.CheckTransactionData `json:"transaction,omitempty"`
}

func (s *Service) effectiveBakongSettings() repository.BakongSettings {
	defaults := repository.BakongSettings{
		APIBaseURL:         s.cfg.BakongAPIBaseURL,
		APIToken:           s.cfg.BakongAPIToken,
		AccountID:          s.cfg.BakongAccountID,
		AccountInformation: s.cfg.BakongAccountInfo,
		Currency:           s.cfg.BakongCurrency,
		MerchantName:       s.cfg.BakongMerchantName,
		MerchantCity:       s.cfg.BakongMerchantCity,
		AcquiringBank:      "",
	}
	if s.repo == nil {
		return defaults
	}
	return s.repo.GetBakongSettings(defaults)
}

func maskToken(tok string) string {
	tok = strings.TrimSpace(tok)
	if tok == "" {
		return ""
	}
	if len(tok) <= 18 {
		return "***"
	}
	return tok[:10] + "..." + tok[len(tok)-8:]
}

func decodeJWTExpiry(tok string) string {
	parts := strings.Split(strings.TrimSpace(tok), ".")
	if len(parts) < 2 {
		return ""
	}
	decoded, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return ""
	}
	var claims struct {
		Exp int64 `json:"exp"`
	}
	if err := json.Unmarshal(decoded, &claims); err != nil || claims.Exp <= 0 {
		return ""
	}
	return time.Unix(claims.Exp, 0).Format("2006-01-02")
}

func (s *Service) GetBakongConfigSummary() BakongStatusSummary {
	cfg := s.effectiveBakongSettings()
	curr := strings.ToUpper(strings.TrimSpace(cfg.Currency))
	if curr == "" {
		curr = "USD"
	}
	return BakongStatusSummary{
		Configured:         strings.TrimSpace(cfg.AccountID) != "" && strings.TrimSpace(cfg.APIToken) != "",
		TokenConfigured:    strings.TrimSpace(cfg.APIToken) != "",
		TokenPreview:       maskToken(cfg.APIToken),
		TokenExpiresAt:     decodeJWTExpiry(cfg.APIToken),
		APIBaseURL:         cfg.APIBaseURL,
		AccountID:          cfg.AccountID,
		AccountInformation: cfg.AccountInformation,
		Currency:           curr,
		MerchantName:       cfg.MerchantName,
		MerchantCity:       cfg.MerchantCity,
		AcquiringBank:      cfg.AcquiringBank,
	}
}

func (s *Service) SaveBakongConfigSettings(req repository.BakongSettings) (BakongStatusSummary, error) {
	if s.repo == nil {
		return BakongStatusSummary{}, fmt.Errorf("database unavailable")
	}
	if err := s.repo.SaveBakongSettings(req); err != nil {
		return BakongStatusSummary{}, err
	}
	return s.GetBakongConfigSummary(), nil
}

func (s *Service) VerifyBakongAccount(accountID string) (*bakong.CheckAccountResponse, error) {
	cfg := s.effectiveBakongSettings()
	if strings.TrimSpace(accountID) == "" {
		accountID = cfg.AccountID
	}
	if strings.TrimSpace(accountID) == "" {
		return nil, fmt.Errorf("bakong_account_id is required")
	}
	client := bakong.NewClient(cfg.APIBaseURL, cfg.APIToken)
	return client.CheckBakongAccount(accountID)
}

func (s *Service) GenerateBakongKHQR(req GenerateKHQRPayload) (*GenerateKHQRResponse, error) {
	cfg := s.effectiveBakongSettings()
	if strings.TrimSpace(cfg.AccountID) == "" {
		return &GenerateKHQRResponse{
			Configured: false,
		}, fmt.Errorf("Bakong Account ID is not configured yet. Please set BAKONG_ACCOUNT_ID in Admin Settings or backend/.env")
	}
	if strings.TrimSpace(cfg.APIToken) == "" {
		return &GenerateKHQRResponse{
			Configured: false,
		}, fmt.Errorf("Bakong API Token is not configured")
	}
	if req.Amount <= 0 {
		return nil, fmt.Errorf("amount must be greater than zero")
	}
	curr := strings.ToUpper(strings.TrimSpace(req.Currency))
	if curr == "" {
		curr = strings.ToUpper(strings.TrimSpace(cfg.Currency))
	}
	if curr == "" {
		curr = "USD"
	}

	billNo := strings.TrimSpace(req.OrderNo)
	if billNo == "" {
		billNo = fmt.Sprintf("VH-%d", time.Now().Unix()%1000000)
	}

	res, err := bakong.GenerateIndividualKHQR(bakong.IndividualRequest{
		BakongAccountID:    cfg.AccountID,
		MerchantName:       cfg.MerchantName,
		MerchantCity:       cfg.MerchantCity,
		AcquiringBank:      cfg.AcquiringBank,
		AccountInformation: cfg.AccountInformation,
		Currency:           curr,
		Amount:             req.Amount,
		BillNumber:         billNo,
		StoreLabel:         cfg.MerchantName,
		MobileNumber:       strings.TrimSpace(req.MobileNumber),
	})
	if err != nil {
		return nil, err
	}

	if s.repo != nil {
		_ = s.repo.SaveBakongTransaction(&repository.BakongTransactionRecord{
			OrderID:   strings.TrimSpace(req.OrderID),
			OrderNo:   billNo,
			MD5:       res.MD5,
			QRString:  res.QR,
			Amount:    req.Amount,
			Currency:  curr,
			Status:    "PENDING",
			ExpiresAt: time.UnixMilli(res.ExpirationMs),
		})
	}

	return &GenerateKHQRResponse{
		Configured:   true,
		QR:           res.QR,
		MD5:          res.MD5,
		Amount:       req.Amount,
		Currency:     curr,
		AccountID:    cfg.AccountID,
		MerchantName: cfg.MerchantName,
		ExpiresAt:    res.ExpirationMs,
	}, nil
}

func (s *Service) CheckBakongPayment(orderID, md5Hash string) (*CheckBakongPaymentResponse, error) {
	md5Hash = strings.TrimSpace(md5Hash)
	if md5Hash == "" {
		return nil, fmt.Errorf("md5 is required")
	}

	var storedRec *repository.BakongTransactionRecord
	if s.repo != nil {
		rec, err := s.repo.GetBakongTransactionByMD5(md5Hash)
		if err == nil {
			storedRec = rec
			if rec.Status == "PAID" {
				return &CheckBakongPaymentResponse{
					Paid:    true,
					Status:  "PAID",
					Message: "Payment already verified via Bakong Open API",
					Transaction: &bakong.CheckTransactionData{
						Hash:          rec.BakongHash,
						FromAccountID: rec.FromAccount,
						Amount:        rec.Amount,
						Currency:      rec.Currency,
						ExternalRef:   rec.ExternalRef,
					},
				}, nil
			}
			if orderID == "" {
				orderID = rec.OrderID
			}
		} else if err != sql.ErrNoRows {
			return nil, err
		}
	}

	cfg := s.effectiveBakongSettings()
	client := bakong.NewClient(cfg.APIBaseURL, cfg.APIToken)
	apiRes, err := client.CheckTransactionByMD5(md5Hash)
	if err != nil {
		return nil, err
	}

	// Bakong Open API: responseCode == 0 means transaction succeeded and data is populated
	if apiRes.ResponseCode == 0 && apiRes.Data != nil {
		txData := apiRes.Data
		ref := strings.TrimSpace(txData.ExternalRef)
		if ref == "" {
			ref = strings.TrimSpace(txData.Hash)
		}
		if ref == "" {
			ref = "KHQR-" + md5Hash[:8]
		}

		if s.repo != nil {
			_ = s.repo.MarkBakongTransactionPaid(md5Hash, txData.Hash, txData.ExternalRef, txData.FromAccountID)
		}

		if orderID != "" && orderID != "offline-local" {
			paidAmt := txData.Amount
			if paidAmt <= 0 && storedRec != nil {
				paidAmt = storedRec.Amount
			}
			// Convert KHR paid amount to USD if order was denominated in USD
			if strings.EqualFold(txData.Currency, "KHR") && storedRec != nil && strings.EqualFold(storedRec.Currency, "USD") {
				paidAmt = storedRec.Amount
			}
			notes := fmt.Sprintf("Verified via Bakong Open API (From: %s, Hash: %s)", txData.FromAccountID, txData.Hash)
			if err := s.repo.RecordOrderPayment(orderID, paidAmt, "KHQR", ref, notes, "", ""); err != nil {
				return nil, fmt.Errorf("payment verified on Bakong but failed to record order payment: %w", err)
			}
			_ = s.repo.UpdateOrderStatus(orderID, "CONFIRMED", "", "")
			s.NotifyConfirmedOrder(orderID)
		}

		return &CheckBakongPaymentResponse{
			Paid:        true,
			Status:      "PAID",
			Message:     "Bakong KHQR payment verified successfully",
			Transaction: txData,
		}, nil
	}

	msg := apiRes.ResponseMessage
	if msg == "" {
		msg = "Waiting for customer Bakong transfer..."
	}
	return &CheckBakongPaymentResponse{
		Paid:      false,
		Status:    "PENDING",
		Message:   msg,
		ErrorCode: apiRes.ErrorCode,
	}, nil
}

