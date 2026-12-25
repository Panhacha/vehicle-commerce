package http

import (
	"net/http"

	"vehicle-commerce/backend/internal/repository"

	"github.com/gin-gonic/gin"
)

func (h *Handler) GetPublicBanners(c *gin.Context) {
	items, err := h.svc.GetHeroBanners(true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load banners"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *Handler) GetAdminBanners(c *gin.Context) {
	items, err := h.svc.GetHeroBanners(false)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load banners"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *Handler) SaveAdminBanners(c *gin.Context) {
	var body struct {
		Items []repository.HeroBannerRecord `json:"items"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid banners payload"})
		return
	}
	saved, err := h.svc.SaveHeroBanners(body.Items)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("banners")
	c.JSON(http.StatusOK, gin.H{"items": saved, "message": "Banners saved successfully"})
}

