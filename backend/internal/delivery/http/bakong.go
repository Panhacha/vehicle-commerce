package http

import (
	"net/http"

	"vehicle-commerce/backend/internal/repository"
	"vehicle-commerce/backend/internal/usecase"

	"github.com/gin-gonic/gin"
)

func (h *Handler) GenerateBakongKHQR(c *gin.Context) {
	var body usecase.GenerateKHQRPayload
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.svc.GenerateBakongKHQR(body)
	if err != nil {
		if res != nil && !res.Configured {
			c.JSON(http.StatusPreconditionRequired, gin.H{
				"error":      err.Error(),
				"configured": false,
			})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": res})
}

func (h *Handler) CheckBakongPayment(c *gin.Context) {
	var body struct {
		OrderID string `json:"order_id"`
		MD5     string `json:"md5" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.svc.CheckBakongPayment(body.OrderID, body.MD5)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": res})
}

func (h *Handler) GetAdminBakongSettings(c *gin.Context) {
	summary := h.svc.GetBakongConfigSummary()
	c.JSON(http.StatusOK, gin.H{"data": summary})
}

func (h *Handler) SaveAdminBakongSettings(c *gin.Context) {
	var body repository.BakongSettings
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	summary, err := h.svc.SaveBakongConfigSettings(body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Bakong settings saved", "data": summary})
}

func (h *Handler) VerifyAdminBakongAccount(c *gin.Context) {
	var body struct {
		AccountID string `json:"account_id"`
	}
	_ = c.ShouldBindJSON(&body)

	res, err := h.svc.VerifyBakongAccount(body.AccountID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": res})
}

