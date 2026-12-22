package http

import (
	"net/http"
	"strings"

	"vehicle-commerce/backend/internal/repository"

	"github.com/gin-gonic/gin"
)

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
	saved, err := h.svc.AddContactMessage(msg)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("contact_messages")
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
