package http

import (
	"net/http"

	"vehicle-commerce/backend/internal/repository"

	"github.com/gin-gonic/gin"
)

func (h *Handler) GetPublicAboutMedia(c *gin.Context) {
	item, err := h.svc.GetAboutBannerMedia()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load about banner media"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": item})
}

func (h *Handler) GetAdminAboutMedia(c *gin.Context) {
	item, err := h.svc.GetAboutBannerMedia()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load about banner media"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": item})
}

func (h *Handler) SaveAdminAboutMedia(c *gin.Context) {
	var body repository.AboutBannerMedia
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid about media payload"})
		return
	}
	saved, err := h.svc.SaveAboutBannerMedia(body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("about_media")
	c.JSON(http.StatusOK, gin.H{"data": saved, "message": "About banner saved successfully"})
}

