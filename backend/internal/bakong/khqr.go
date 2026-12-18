package bakong

import (
	"bytes"
	"crypto/md5"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// IndividualRequest holds fields needed to build an EMVCo KHQR string for an individual/solo merchant.
type IndividualRequest struct {
	BakongAccountID    string
	MerchantName       string
	MerchantCity       string
	AcquiringBank      string
	AccountInformation string
	Currency           string // "USD" or "KHR"
	Amount             float64
	BillNumber         string
	StoreLabel         string
	MobileNumber       string
	CreatedMs          int64
	ExpirationMs       int64
}

// KHQRResult represents the generated EMVCo KHQR payload and its MD5 lookup identifier.
type KHQRResult struct {
	QR           string `json:"qr"`
	MD5          string `json:"md5"`
	CreatedMs    int64  `json:"created_ms"`
	ExpirationMs int64  `json:"expiration_ms"`
}

func tlv(tag, val string) string {
	return fmt.Sprintf("%s%02d%s", tag, len(val), val)
}

func truncate(s string, max int) string {
	s = strings.TrimSpace(s)
	if len(s) <= max {
		return s
	}
	return s[:max]
}

// CRC16CCITT calculates the EMVCo CRC-16/CCITT-FALSE checksum (poly 0x1021, init 0xFFFF).
func CRC16CCITT(data string) string {
	crc := uint16(0xFFFF)
	for i := 0; i < len(data); i++ {
		crc ^= uint16(data[i]) << 8
		for j := 0; j < 8; j++ {
			if (crc & 0x8000) != 0 {
				crc = (crc << 1) ^ 0x1021
			} else {
				crc <<= 1
			}
		}
	}
	return fmt.Sprintf("%04X", crc)
}

// GenerateIndividualKHQR constructs a standard NBC Bakong KHQR payload and computes its MD5 hash.
func GenerateIndividualKHQR(req IndividualRequest) (*KHQRResult, error) {
	accountID := strings.TrimSpace(req.BakongAccountID)
	if accountID == "" {
		return nil, fmt.Errorf("bakong_account_id is required")
	}

	merchantName := truncate(req.MerchantName, 25)
	if merchantName == "" {
		merchantName = "AUTOCAR DRIVEX"
	}

	merchantCity := truncate(req.MerchantCity, 15)
	if merchantCity == "" {
		merchantCity = "Phnom Penh"
	}

	createdMs := req.CreatedMs
	if createdMs <= 0 {
		createdMs = time.Now().UnixMilli()
	}
	expiresMs := req.ExpirationMs
	if expiresMs <= 0 {
		expiresMs = createdMs + int64(5*60*1000) // default 5 minutes expiration for dynamic KHQR
	}

	isDynamic := req.Amount > 0
	var b strings.Builder

	// Tag 00: Payload Format Indicator
	b.WriteString(tlv("00", "01"))

	// Tag 01: Point of Initiation Method ("12" dynamic, "11" static)
	if isDynamic {
		b.WriteString(tlv("01", "12"))
	} else {
		b.WriteString(tlv("01", "11"))
	}

	// Tag 29: Bakong Individual Account Information
	var tag29 strings.Builder
	tag29.WriteString(tlv("00", truncate(accountID, 32)))
	if strings.TrimSpace(req.AccountInformation) != "" {
		tag29.WriteString(tlv("01", truncate(req.AccountInformation, 32)))
	}
	if strings.TrimSpace(req.AcquiringBank) != "" {
		tag29.WriteString(tlv("02", truncate(req.AcquiringBank, 25)))
	}
	b.WriteString(tlv("29", tag29.String()))

	// Tag 52: Merchant Category Code
	b.WriteString(tlv("52", "5999"))

	// Tag 53: Transaction Currency ("840" USD, "116" KHR)
	currencyUpper := strings.ToUpper(strings.TrimSpace(req.Currency))
	if currencyUpper == "KHR" {
		b.WriteString(tlv("53", "116"))
	} else {
		currencyUpper = "USD"
		b.WriteString(tlv("53", "840"))
	}

	// Tag 54: Transaction Amount
	if isDynamic {
		var amtStr string
		if currencyUpper == "KHR" {
			amtStr = strconv.FormatInt(int64(math.Round(req.Amount)), 10)
		} else {
			rounded := math.Round(req.Amount*100) / 100
			amtStr = strconv.FormatFloat(rounded, 'f', -1, 64)
		}
		b.WriteString(tlv("54", amtStr))
	}

	// Tag 58: Country Code
	b.WriteString(tlv("58", "KH"))

	// Tag 59: Merchant Name
	b.WriteString(tlv("59", merchantName))

	// Tag 60: Merchant City
	b.WriteString(tlv("60", merchantCity))

	// Tag 62: Additional Data Field Template
	var tag62 strings.Builder
	if strings.TrimSpace(req.BillNumber) != "" {
		tag62.WriteString(tlv("01", truncate(req.BillNumber, 25)))
	}
	if strings.TrimSpace(req.MobileNumber) != "" {
		tag62.WriteString(tlv("02", truncate(req.MobileNumber, 25)))
	}
	if strings.TrimSpace(req.StoreLabel) != "" {
		tag62.WriteString(tlv("03", truncate(req.StoreLabel, 25)))
	}
	if tag62.Len() > 0 {
		b.WriteString(tlv("62", tag62.String()))
	}

	// Tag 99: Bakong Timestamp (required on dynamic QR)
	if isDynamic {
		var tag99 strings.Builder
		tag99.WriteString(tlv("00", strconv.FormatInt(createdMs, 10)))
		tag99.WriteString(tlv("01", strconv.FormatInt(expiresMs, 10)))
		b.WriteString(tlv("99", tag99.String()))
	}

	// Tag 63: CRC16
	payloadWithoutCRC := b.String() + "6304"
	crc := CRC16CCITT(payloadWithoutCRC)
	fullQR := payloadWithoutCRC + crc

	sum := md5.Sum([]byte(fullQR))
	md5Hex := hex.EncodeToString(sum[:])

	return &KHQRResult{
		QR:           fullQR,
		MD5:          md5Hex,
		CreatedMs:    createdMs,
		ExpirationMs: expiresMs,
	}, nil
}

// Client communicates with NBC Bakong Open API endpoints.
type Client struct {
	BaseURL    string
	Token      string
	httpClient *http.Client
}

func NewClient(baseURL, token string) *Client {
	if strings.TrimSpace(baseURL) == "" {
		baseURL = "https://api-bakong.nbc.gov.kh"
	}
	return &Client{
		BaseURL:    strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		Token:      strings.TrimSpace(token),
		httpClient: &http.Client{Timeout: 12 * time.Second},
	}
}

type CheckTransactionData struct {
	Hash          string  `json:"hash"`
	FromAccountID string  `json:"fromAccountId"`
	ToAccountID   string  `json:"toAccountId"`
	Currency      string  `json:"currency"`
	Amount        float64 `json:"amount"`
	Description   string  `json:"description"`
	CreatedDateMs int64   `json:"createdDateMs"`
	ExternalRef   string  `json:"externalRef"`
}

type CheckTransactionResponse struct {
	ResponseCode    int                   `json:"responseCode"`
	ResponseMessage string                `json:"responseMessage"`
	ErrorCode       *int                  `json:"errorCode"`
	Data            *CheckTransactionData `json:"data"`
}

type CheckAccountResponse struct {
	ResponseCode    int         `json:"responseCode"`
	ResponseMessage string      `json:"responseMessage"`
	ErrorCode       *int        `json:"errorCode"`
	Data            interface{} `json:"data"`
}

func (c *Client) postJSON(path string, reqBody interface{}, out interface{}) error {
	if c.Token == "" {
		return fmt.Errorf("BAKONG_API_TOKEN is not configured")
	}

	raw, err := json.Marshal(reqBody)
	if err != nil {
		return err
	}

	req, err := http.NewRequest(http.MethodPost, c.BaseURL+path, bytes.NewReader(raw))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.Token)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("bakong API request failed: %w", err)
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return err
	}

	if resp.StatusCode >= 400 {
		return fmt.Errorf("bakong API HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(respBytes)))
	}

	if err := json.Unmarshal(respBytes, out); err != nil {
		return fmt.Errorf("invalid bakong API response: %w", err)
	}
	return nil
}

// CheckTransactionByMD5 queries /v1/check_transaction_by_md5 on the Bakong Open API.
func (c *Client) CheckTransactionByMD5(md5Hash string) (*CheckTransactionResponse, error) {
	var out CheckTransactionResponse
	err := c.postJSON("/v1/check_transaction_by_md5", map[string]string{
		"md5": strings.TrimSpace(md5Hash),
	}, &out)
	if err != nil {
		return nil, err
	}
	return &out, nil
}

// CheckBakongAccount queries /v1/check_bakong_account to confirm an account exists in Bakong.
func (c *Client) CheckBakongAccount(accountID string) (*CheckAccountResponse, error) {
	var out CheckAccountResponse
	err := c.postJSON("/v1/check_bakong_account", map[string]string{
		"accountId": strings.TrimSpace(accountID),
	}, &out)
	if err != nil {
		return nil, err
	}
	return &out, nil
}

