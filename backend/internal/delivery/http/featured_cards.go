package http

import (
	"net/http"

	"vehicle-commerce/backend/internal/repository"

	"github.com/gin-gonic/gin"
)

func (h *Handler) GetPublicFeaturedCards(c *gin.Context) {
	items, err := h.svc.GetHomeFeaturedCards(true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load featured cards"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *Handler) GetAdminFeaturedCards(c *gin.Context) {
	items, err := h.svc.GetHomeFeaturedCards(false)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load featured cards"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *Handler) SaveAdminFeaturedCards(c *gin.Context) {
	var body struct {
		Items []repository.HomeFeaturedCardRecord `json:"items"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid featured cards payload"})
		return
	}
	saved, err := h.svc.SaveHomeFeaturedCards(body.Items)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("featured_cards")
	c.JSON(http.StatusOK, gin.H{"items": saved, "message": "Featured cards saved successfully"})
}

