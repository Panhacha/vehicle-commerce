package http

import (
	"net/http"

	"vehicle-commerce/backend/internal/repository"

	"github.com/gin-gonic/gin"
)

func (h *Handler) GetPublicTestimonials(c *gin.Context) {
	items, err := h.svc.GetTestimonials(true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load testimonials"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *Handler) GetAdminTestimonials(c *gin.Context) {
	items, err := h.svc.GetTestimonials(false)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load testimonials"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *Handler) SaveAdminTestimonials(c *gin.Context) {
	var body struct {
		Items []repository.TestimonialRecord `json:"items"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid testimonials payload"})
		return
	}
	saved, err := h.svc.SaveTestimonials(body.Items)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("testimonials")
	c.JSON(http.StatusOK, gin.H{"items": saved, "message": "Testimonials saved successfully"})
}

