package http

import (
	"net/http"
	"strings"

	"vehicle-commerce/backend/internal/repository"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func (h *Handler) resolveOptionalAccount(c *gin.Context) (id, name, email string) {
	authHeader := c.GetHeader("Authorization")
	if !strings.HasPrefix(authHeader, "Bearer ") || len(authHeader) <= len("Bearer ") {
		return "", "", ""
	}
	tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
	claims := jwt.MapClaims{}
	token, err := jwt.ParseWithClaims(tokenStr, claims, func(token *jwt.Token) (interface{}, error) {
		if token.Method != jwt.SigningMethodHS256 {
			return nil, jwt.ErrSignatureInvalid
		}
		return []byte(h.cfg.JWTSecret), nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}))
	if err != nil || token == nil || !token.Valid {
		return "", "", ""
	}
	userID, ok := claims["sub"].(string)
	if !ok || strings.TrimSpace(userID) == "" {
		return "", "", ""
	}
	user, err := h.svc.GetUserByID(userID)
	if err != nil || user == nil {
		return userID, "", ""
	}
	return user.ID, strings.TrimSpace(user.FullName), strings.TrimSpace(user.Email)
}

func (h *Handler) GetPublicContactInfo(c *gin.Context) {
	info, err := h.svc.GetContactPageInfo()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load contact info"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": info})
}

func (h *Handler) SubmitContactMessage(c *gin.Context) {
	var msg repository.ContactMessage
	if err := c.ShouldBindJSON(&msg); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid contact message payload"})
		return
	}
	// Authoritatively resolve logged-in account from Bearer token when present
	if accID, accName, accEmail := h.resolveOptionalAccount(c); accID != "" {
		msg.AccountID = accID
		if accName != "" {
			msg.AccountName = accName
			// Always use the authenticated user's account name instead of free-text input
			msg.Name = accName
		}
		if accEmail != "" {
			msg.AccountEmail = accEmail
		}
	} else {
		// Prevent unauthenticated clients from spoofing account_id
		msg.AccountID = ""
		msg.AccountName = ""
		msg.AccountEmail = ""
	}
	saved, err := h.svc.AddContactMessage(msg)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("contact_messages")
	h.svc.NotifyContactMessage(
		saved.ID,
		saved.AccountName,
		saved.AccountEmail,
		saved.Name,
		saved.Phone,
		saved.BranchName,
		saved.Topic,
		saved.Message,
	)
	c.JSON(http.StatusCreated, gin.H{"data": saved, "message": "Message sent successfully"})
}

func (h *Handler) GetAdminContactInfo(c *gin.Context) {
	info, err := h.svc.GetContactPageInfo()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load contact info"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": info})
}

func (h *Handler) SaveAdminContactInfo(c *gin.Context) {
	var info repository.ContactPageInfo
	if err := c.ShouldBindJSON(&info); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid contact info payload"})
		return
	}
	saved, err := h.svc.SaveContactPageInfo(info)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save contact info"})
		return
	}
	h.broker.Broadcast("contact_info")
	c.JSON(http.StatusOK, gin.H{"data": saved, "message": "Contact settings saved successfully"})
}

func (h *Handler) GetAdminContactMessages(c *gin.Context) {
	items, err := h.svc.GetContactMessages()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load contact messages"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": items})
}

func (h *Handler) UpdateAdminContactMessageStatus(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	var body struct {
		Status string `json:"status"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status payload"})
		return
	}
	status := strings.ToUpper(strings.TrimSpace(body.Status))
	if status != "NEW" && status != "READ" && status != "RESOLVED" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Status must be NEW, READ, or RESOLVED"})
		return
	}
	items, err := h.svc.GetContactMessages()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load contact messages"})
		return
	}
	found := false
	for i := range items {
		if items[i].ID == id {
			items[i].Status = status
			found = true
			break
		}
	}
	if !found {
		c.JSON(http.StatusNotFound, gin.H{"error": "Message not found"})
		return
	}
	if err := h.svc.SaveContactMessages(items); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update message"})
		return
	}
	h.broker.Broadcast("contact_messages")
	c.JSON(http.StatusOK, gin.H{"data": items})
}

func (h *Handler) DeleteAdminContactMessage(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	items, err := h.svc.GetContactMessages()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load contact messages"})
		return
	}
	filtered := make([]repository.ContactMessage, 0, len(items))
	for _, item := range items {
		if item.ID != id {
			filtered = append(filtered, item)
		}
	}
	if err := h.svc.SaveContactMessages(filtered); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete message"})
		return
	}
	h.broker.Broadcast("contact_messages")
	c.JSON(http.StatusOK, gin.H{"data": filtered})
}
