package http

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

func (h *Handler) GoogleCustomerAuth(c *gin.Context) {
	var body struct {
		Credential string `json:"credential"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Google sign-in payload"})
		return
	}

	resp, err := h.svc.LoginWithGoogle(body.Credential)
	if err != nil {
		status := http.StatusUnauthorized
		if strings.Contains(err.Error(), "disabled") {
			status = http.StatusForbidden
		}
		c.JSON(status, gin.H{"error": err.Error()})
		return
	}

	h.svc.RecordCustomerLoginAudit(resp.User.ID, "GOOGLE_LOGIN", c.ClientIP(), c.GetHeader("User-Agent"))
	h.svc.NotifyCustomerLogin(resp.User.ID, resp.User.FullName, resp.User.Email, "Google", c.ClientIP())

	c.JSON(http.StatusOK, gin.H{
		"message": "ចូលប្រើប្រាស់ជាមួយ Google ជោគជ័យ",
		"token":   resp.Token,
		"user":    resp.User,
	})
}

func (h *Handler) UpdateCustomerAvatar(c *gin.Context) {
	userID := c.GetString("user_id")
	var body struct {
		AvatarURL string `json:"avatar_url"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid avatar payload"})
		return
	}
	if err := h.svc.UpdateCustomerAvatar(userID, body.AvatarURL); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message":    "Profile photo updated",
		"avatar_url": strings.TrimSpace(body.AvatarURL),
	})
}

