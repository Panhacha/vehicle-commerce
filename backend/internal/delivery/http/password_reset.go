package http

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

func (h *Handler) ForgotCustomerPassword(c *gin.Context) {
	var body struct {
		Email string `json:"email"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Please provide a valid email address"})
		return
	}
	if err := h.svc.RequestPasswordResetOTP(body.Email); err != nil {
		msg := err.Error()
		status := http.StatusBadRequest
		if strings.Contains(msg, "not configured") {
			status = http.StatusServiceUnavailable
		} else if strings.Contains(msg, "no account found") {
			status = http.StatusNotFound
		}
		c.JSON(status, gin.H{"error": msg})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "A 6-digit OTP code has been sent to your email.",
	})
}

func (h *Handler) ResetCustomerPasswordWithOTP(c *gin.Context) {
	var body struct {
		Email       string `json:"email"`
		OTP         string `json:"otp"`
		NewPassword string `json:"new_password"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid reset password payload"})
		return
	}
	if err := h.svc.ConfirmPasswordResetOTP(body.Email, body.OTP, body.NewPassword); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.svc.NotifyPasswordReset(body.Email, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{
		"message": "Password reset successfully! You can now sign in with your new password.",
	})
}

