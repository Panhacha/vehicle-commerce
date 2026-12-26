package http

import (
	"compress/gzip"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"vehicle-commerce/backend/internal/config"
	"vehicle-commerce/backend/internal/domain"
	"vehicle-commerce/backend/internal/usecase"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

type Handler struct {
	svc    *usecase.Service
	cfg    *config.Config
	broker *EventBroker
}

func NewHandler(svc *usecase.Service, cfg *config.Config) *Handler {
	return &Handler{svc: svc, cfg: cfg, broker: NewEventBroker()}
}

func (h *Handler) InitRouter() *gin.Engine {
	r := gin.Default()

	// CORS config
	corsConfig := cors.DefaultConfig()
	corsConfig.AllowAllOrigins = true
	corsConfig.AllowHeaders = []string{"Origin", "Content-Length", "Content-Type", "Authorization"}
	corsConfig.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
	r.Use(cors.New(corsConfig))
	r.Use(gzipMiddleware())
	r.Use(publicCacheMiddleware())

	api := r.Group("/api/v1")
	{
		api.GET("/health", h.HealthCheck)
		api.GET("/events", h.StreamEvents)
		api.POST("/auth/login", h.Login)
		api.POST("/auth/register", h.RegisterCustomer)
		api.POST("/auth/customer/register", h.RegisterCustomer)
		api.POST("/auth/customer/login", h.CustomerLogin)
		api.POST("/auth/customer/google", h.GoogleCustomerAuth)
		api.POST("/auth/customer/forgot-password", h.ForgotCustomerPassword)
		api.POST("/auth/customer/reset-password", h.ResetCustomerPasswordWithOTP)

		// Public Catalog & Branches
		api.GET("/branches", h.GetBranches)
		api.GET("/categories", h.GetCategories)
		api.GET("/products", h.GetProducts)
		api.GET("/products/:id", h.GetProductByID)
		api.GET("/vehicles", h.GetVehicleUnits)
		api.GET("/testimonials", h.GetPublicTestimonials)
		api.GET("/banners", h.GetPublicBanners)
		api.GET("/featured-cards", h.GetPublicFeaturedCards)
		api.GET("/about-media", h.GetPublicAboutMedia)
		api.GET("/contact-info", h.GetPublicContactInfo)
		api.POST("/contact-messages", h.SubmitContactMessage)

		// Public Tools & Services
		api.POST("/calculator/loan", h.CalculateLoan)
		api.POST("/installments", h.SubmitInstallmentApplication)
		api.POST("/trade-in", h.SubmitTradeIn)
		api.POST("/orders", h.CreateOrder)
		api.GET("/orders/track", h.TrackCustomerOrder)
		api.POST("/orders/:id/confirm-payment", h.ConfirmCustomerPayment)
		api.POST("/payments/bakong/khqr", h.GenerateBakongKHQR)
		api.POST("/payments/bakong/check", h.CheckBakongPayment)

		// Authenticated Customer Profile & Self-Service Portal
		customer := api.Group("/customer")
		customer.Use(h.AuthMiddleware())
		{
			customer.GET("/profile", h.GetCustomerProfile)
			customer.PATCH("/profile", h.UpdateCustomerProfile)
			customer.PATCH("/avatar", h.UpdateCustomerAvatar)
			customer.POST("/password", h.ChangeCustomerPassword)
			customer.GET("/orders", h.GetCustomerOrders)
			customer.GET("/installments", h.GetCustomerInstallments)
			customer.GET("/installment-schedules", h.GetCustomerInstallmentSchedules)
			customer.GET("/trade-ins", h.GetCustomerTradeIns)
		}

		// Admin & Staff Operations
		admin := api.Group("/admin")
		admin.Use(h.AuthMiddleware(), h.ActiveAdminMiddleware())
		{
			admin.GET("/me", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"), h.GetCurrentAdmin)
			admin.GET("/orders", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetOrders)
			admin.GET("/orders/lookup", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"), h.GetOrderForPayment)
			admin.PATCH("/orders/:id/status", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.UpdateOrderStatus)
			admin.POST("/orders/:id/payments", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"), h.RecordOrderPayment)
			admin.GET("/inventory", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"), h.GetBranchInventory)
			admin.GET("/inventory/transfers", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetStockTransfers)
			admin.POST("/inventory/transfers", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.CreateStockTransfer)
			admin.PATCH("/inventory/transfers/:id/:action", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.UpdateStockTransfer)
			admin.POST("/inventory/stock", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.AddBranchStock)
			admin.POST("/inventory/vehicles", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.AddVehicleInventory)
			admin.GET("/inventory/history", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"), h.GetStockMovements)
			admin.GET("/trade-in", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetTradeInRequests)
			admin.PATCH("/trade-in/:id/appraise", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.AppraiseTradeIn)
			admin.GET("/installments", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetInstallments)
			admin.PATCH("/installments/:id/status", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.UpdateInstallmentStatus)
			admin.GET("/installment-schedules", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetInstallmentSchedules)
			admin.PATCH("/installment-schedules/:id/payment", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"), h.RecordInstallmentPayment)
			admin.POST("/installment-schedules/:id/reminder", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.SendInstallmentReminder)
			admin.GET("/users", h.RequireRoles("SUPER_ADMIN"), h.GetAdminUsers)
			admin.POST("/users", h.RequireRoles("SUPER_ADMIN"), h.CreateAdminUser)
			admin.PATCH("/users/:id", h.RequireRoles("SUPER_ADMIN"), h.UpdateAdminUser)
			admin.DELETE("/users/:id", h.RequireRoles("SUPER_ADMIN"), h.DeleteAdminUser)
			admin.GET("/customers", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminCustomers)
			admin.GET("/customers/:id/activity", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminCustomerActivity)
			admin.PATCH("/customers/:id/status", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.UpdateCustomerStatus)
			admin.PATCH("/customers/:id/password", h.RequireRoles("SUPER_ADMIN"), h.ResetCustomerPassword)
			admin.DELETE("/customers/:id", h.RequireRoles("SUPER_ADMIN"), h.DeleteAdminCustomer)
			admin.GET("/products", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN", "STAFF"), h.GetAdminProducts)
			admin.POST("/products", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.CreateAdminProduct)
			admin.PUT("/products/:id", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.UpdateAdminProduct)
			admin.PATCH("/products/:id/status", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.ToggleAdminProductStatus)
			admin.DELETE("/products/:id", h.RequireRoles("SUPER_ADMIN"), h.DeleteAdminProduct)
			admin.GET("/telegram/status", h.RequireRoles("SUPER_ADMIN"), h.GetTelegramStatus)
			admin.GET("/telegram/logs", h.RequireRoles("SUPER_ADMIN"), h.GetNotificationLogs)
			admin.DELETE("/telegram/logs", h.RequireRoles("SUPER_ADMIN"), h.ClearNotificationLogs)
			admin.POST("/telegram/logs/:id/resend", h.RequireRoles("SUPER_ADMIN"), h.ResendNotification)
			admin.POST("/telegram/test", h.RequireRoles("SUPER_ADMIN"), h.TestTelegramAlert)
			admin.GET("/bakong/settings", h.RequireRoles("SUPER_ADMIN"), h.GetAdminBakongSettings)
			admin.POST("/bakong/settings", h.RequireRoles("SUPER_ADMIN"), h.SaveAdminBakongSettings)
			admin.POST("/bakong/verify-account", h.RequireRoles("SUPER_ADMIN"), h.VerifyAdminBakongAccount)
			admin.GET("/testimonials", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminTestimonials)
			admin.PUT("/testimonials", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.SaveAdminTestimonials)
			admin.GET("/banners", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminBanners)
			admin.PUT("/banners", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.SaveAdminBanners)
			admin.GET("/about-media", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminAboutMedia)
			admin.PUT("/about-media", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.SaveAdminAboutMedia)
			admin.GET("/featured-cards", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminFeaturedCards)
			admin.PUT("/featured-cards", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.SaveAdminFeaturedCards)
			admin.GET("/contact-info", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminContactInfo)
			admin.PUT("/contact-info", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.SaveAdminContactInfo)
			admin.GET("/contact-messages", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.GetAdminContactMessages)
			admin.PATCH("/contact-messages/:id", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.UpdateAdminContactMessageStatus)
			admin.DELETE("/contact-messages/:id", h.RequireRoles("SUPER_ADMIN", "BRANCH_ADMIN"), h.DeleteAdminContactMessage)
		}
	}

	return r
}

func (h *Handler) HealthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":  "healthy",
		"service": "Vehicle E-commerce & Multi-Branch Backend API",
		"version": "1.0.0",
	})
}

func (h *Handler) Login(c *gin.Context) {
	var req domain.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resp, err := h.svc.Login(req.Username, req.Password)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, resp)
}

func (h *Handler) RegisterCustomer(c *gin.Context) {
	var req domain.CustomerRegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resp, err := h.svc.RegisterCustomer(&req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	h.svc.NotifyNewCustomer(resp.User.ID, resp.User.FullName, resp.User.Phone, resp.User.Email, c.ClientIP())

	c.JSON(http.StatusCreated, gin.H{
		"message": "ចុះឈ្មោះគណនីជោគជ័យ",
		"token":   resp.Token,
		"user":    resp.User,
	})
}

func (h *Handler) CustomerLogin(c *gin.Context) {
	var req domain.CustomerLoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resp, err := h.svc.Login(req.Identifier, req.Password)
	if err != nil {
		if strings.Contains(err.Error(), "disabled") {
			c.JSON(http.StatusForbidden, gin.H{"error": "គណនីរបស់អ្នកត្រូវបានផ្អាកបណ្តោះអាសន្ន សូមទាក់ទង Admin!"})
			return
		}
		c.JSON(http.StatusUnauthorized, gin.H{"error": "លេខទូរស័ព្ទ អ៊ីមែល ឬលេខសម្ងាត់មិនត្រឹមត្រូវ"})
		return
	}

	h.svc.RecordCustomerLoginAudit(resp.User.ID, "CUSTOMER_LOGIN", c.ClientIP(), c.GetHeader("User-Agent"))
	h.svc.NotifyCustomerLogin(resp.User.ID, resp.User.FullName, req.Identifier, "Password", c.ClientIP())

	c.JSON(http.StatusOK, gin.H{
		"message": "ចូលប្រើប្រាស់ជោគជ័យ",
		"token":   resp.Token,
		"user":    resp.User,
	})
}

func (h *Handler) GetCustomerProfile(c *gin.Context) {
	userID := c.GetString("user_id")
	profile, err := h.svc.GetCustomerProfile(userID)
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Profile not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": profile})
}

func (h *Handler) UpdateCustomerProfile(c *gin.Context) {
	userID := c.GetString("user_id")
	var req domain.UpdateCustomerProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	profile, err := h.svc.UpdateCustomerProfile(userID, &req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "រក្សាទុកព័ត៌មានគណនីជោគជ័យ",
		"data":    profile,
	})
}

func (h *Handler) ChangeCustomerPassword(c *gin.Context) {
	userID := c.GetString("user_id")
	var req domain.ChangeCustomerPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.svc.ChangeCustomerPassword(userID, &req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "ប្តូរលេខសម្ងាត់ជោគជ័យ!"})
}

func (h *Handler) GetCustomerOrders(c *gin.Context) {
	userID := c.GetString("user_id")
	orders, err := h.svc.GetCustomerOrders(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": orders})
}

func (h *Handler) GetCustomerInstallments(c *gin.Context) {
	userID := c.GetString("user_id")
	apps, err := h.svc.GetCustomerInstallments(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": apps})
}

func (h *Handler) GetCustomerInstallmentSchedules(c *gin.Context) {
	userID := c.GetString("user_id")
	schedules, err := h.svc.GetCustomerInstallmentSchedules(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": schedules})
}

func (h *Handler) GetCustomerTradeIns(c *gin.Context) {
	userID := c.GetString("user_id")
	list, err := h.svc.GetCustomerTradeIns(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": list})
}

func (h *Handler) GetBranches(c *gin.Context) {
	branches, err := h.svc.GetBranches()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": branches})
}

func (h *Handler) GetCategories(c *gin.Context) {
	cats, err := h.svc.GetCategories()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": cats})
}

func (h *Handler) GetProducts(c *gin.Context) {
	cat := c.Query("category")
	search := c.Query("search")

	products, err := h.svc.GetProducts(cat, search)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": products})
}

func (h *Handler) GetProductByID(c *gin.Context) {
	id := c.Param("id")
	product, err := h.svc.GetProduct(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": product})
}

func (h *Handler) GetVehicleUnits(c *gin.Context) {
	prodID := c.Query("product_id")
	branchID := c.Query("branch_id")

	items, err := h.svc.GetVehicleItems(prodID, branchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": items})
}

func (h *Handler) CalculateLoan(c *gin.Context) {
	var req domain.LoanCalculationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res := h.svc.CalculateInstallment(req)
	c.JSON(http.StatusOK, res)
}

func (h *Handler) SubmitTradeIn(c *gin.Context) {
	var req domain.TradeInRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.svc.SubmitTradeIn(&req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Trade-in request submitted successfully", "data": res})
}

func (h *Handler) SubmitInstallmentApplication(c *gin.Context) {
	var body struct {
		CustomerName          string  `json:"customer_name" binding:"required"`
		CustomerPhone         string  `json:"customer_phone" binding:"required"`
		BranchID              string  `json:"branch_id"`
		VehicleProductID      string  `json:"vehicle_product_id"`
		VehiclePrice          float64 `json:"vehicle_price"`
		DownPayment           float64 `json:"down_payment"`
		DownPaymentPercentage float64 `json:"down_payment_percentage"`
		LoanAmount            float64 `json:"loan_amount"`
		InterestRateAnnual    float64 `json:"interest_rate_annual"`
		TermMonths            int     `json:"term_months"`
		MonthlyInstallment    float64 `json:"monthly_installment"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	app := domain.InstallmentApplication{
		BranchID:              body.BranchID,
		VehiclePrice:          body.VehiclePrice,
		DownPayment:           body.DownPayment,
		DownPaymentPercentage: body.DownPaymentPercentage,
		LoanAmount:            body.LoanAmount,
		InterestRateAnnual:    body.InterestRateAnnual,
		TermMonths:            body.TermMonths,
		MonthlyInstallment:    body.MonthlyInstallment,
		Status:                "SUBMITTED",
	}

	res, err := h.svc.SubmitInstallmentApplication(&app, body.CustomerName, body.CustomerPhone, body.VehicleProductID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("installments")
	c.JSON(http.StatusCreated, gin.H{"message": "Installment application submitted successfully", "data": res})
}

func (h *Handler) CreateOrder(c *gin.Context) {
	var req domain.CreateOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	order, err := h.svc.PlaceOrder(&req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("orders")
	c.JSON(http.StatusCreated, gin.H{"message": "Order placed successfully", "data": order})
}

func (h *Handler) TrackCustomerOrder(c *gin.Context) {
	reference := strings.TrimSpace(c.Query("reference"))
	if reference == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Order reference or phone number is required"})
		return
	}
	order, err := h.svc.GetOrderByReference(reference, "")
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "No booking found with this reference or phone number"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": order})
}

func (h *Handler) ConfirmCustomerPayment(c *gin.Context) {
	orderID := c.Param("id")
	var body struct {
		Amount float64 `json:"amount"`
		Method string  `json:"method"`
		Ref    string  `json:"ref"`
	}
	_ = c.ShouldBindJSON(&body)
	if body.Amount <= 0 {
		body.Amount = 1000
	}
	if body.Method == "" {
		body.Method = "KHQR"
	}
	if body.Ref == "" {
		body.Ref = fmt.Sprintf("KHQR-NBC-%d", time.Now().Unix()%100000)
	}

	// Record payment and update status to CONFIRMED
	_ = h.svc.RecordOrderPayment(orderID, body.Amount, body.Method, body.Ref, "Customer confirmed Bakong KHQR transfer", "", "")
	_ = h.svc.UpdateOrderStatus(orderID, "CONFIRMED", "", "")
	h.svc.NotifyConfirmedOrder(orderID)

	c.JSON(http.StatusOK, gin.H{"message": "Payment confirmation received and order confirmed"})
}

// Admin Handlers
func (h *Handler) GetOrders(c *gin.Context) {
	branchID := c.Query("branch_id")
	status := c.Query("status")

	orders, err := h.svc.GetOrders(branchID, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": orders})
}

func (h *Handler) GetCurrentAdmin(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"id":        c.GetString("user_id"),
		"role":      c.GetString("role"),
		"branch_id": c.GetString("branch_id"),
	})
}

func (h *Handler) GetOrderForPayment(c *gin.Context) {
	reference := strings.TrimSpace(c.Query("reference"))
	if reference == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Order number is required"})
		return
	}
	order, err := h.svc.GetOrderByReference(reference, c.GetString("branch_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": order})
}

func (h *Handler) UpdateOrderStatus(c *gin.Context) {
	var body struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	switch body.Status {
	case "PENDING", "CONFIRMED", "PREPARING", "PROCESSING", "READY_FOR_DELIVERY", "READY_FOR_PICKUP", "COMPLETED", "CANCELLED":
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid order status"})
		return
	}
	err := h.svc.UpdateOrderStatus(c.Param("id"), body.Status, c.GetString("branch_id"), c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("orders")
	c.JSON(http.StatusOK, gin.H{"message": "Order status updated"})
}

func (h *Handler) RecordOrderPayment(c *gin.Context) {
	var body struct {
		Amount          float64 `json:"amount" binding:"required,gt=0"`
		PaymentMethod   string  `json:"payment_method" binding:"required"`
		ReferenceNumber string  `json:"reference_number"`
		Notes           string  `json:"notes"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	switch body.PaymentMethod {
	case "CASH", "KHQR", "BANK_TRANSFER", "CARD", "OTHER":
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payment method"})
		return
	}
	err := h.svc.RecordOrderPayment(c.Param("id"), body.Amount, body.PaymentMethod, body.ReferenceNumber, body.Notes, c.GetString("branch_id"), c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("orders")
	c.JSON(http.StatusCreated, gin.H{"message": "Payment recorded"})
}

func (h *Handler) GetBranchInventory(c *gin.Context) {
	branchID := c.Query("branch_id")
	inv, err := h.svc.GetBranchInventory(branchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": inv})
}

func (h *Handler) GetStockTransfers(c *gin.Context) {
	transfers, err := h.svc.GetStockTransfers(c.GetString("branch_id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": transfers})
}

func (h *Handler) CreateStockTransfer(c *gin.Context) {
	var req domain.InterBranchTransferRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if c.GetString("role") != "SUPER_ADMIN" && req.FromBranchID != c.GetString("branch_id") {
		c.JSON(http.StatusForbidden, gin.H{"error": "Transfers must originate from your assigned branch"})
		return
	}
	id, err := h.svc.CreateStockTransfer(&req, c.GetString("user_id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Stock transfer request created", "id": id})
}

func (h *Handler) UpdateStockTransfer(c *gin.Context) {
	action := c.Param("action")
	if action != "approve" && action != "receive" && action != "reject" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid transfer action"})
		return
	}
	err := h.svc.UpdateStockTransfer(c.Param("id"), action, c.GetString("branch_id"), c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer not found or not available for this action"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Stock transfer updated"})
}

func (h *Handler) AddBranchStock(c *gin.Context) {
	var body struct {
		BranchID     string `json:"branch_id" binding:"required"`
		ProductID    string `json:"product_id" binding:"required"`
		Quantity     int    `json:"quantity" binding:"required,min=1"`
		MinThreshold int    `json:"min_threshold" binding:"min=0"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if c.GetString("role") != "SUPER_ADMIN" && body.BranchID != c.GetString("branch_id") {
		c.JSON(http.StatusForbidden, gin.H{"error": "Stock can only be adjusted for your assigned branch"})
		return
	}
	if err := h.svc.AddBranchStock(body.BranchID, body.ProductID, body.Quantity, body.MinThreshold, c.GetString("user_id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Stock added"})
}

func (h *Handler) AddVehicleInventory(c *gin.Context) {
	var req domain.CreateVehicleItemRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if c.GetString("role") != "SUPER_ADMIN" && req.BranchID != c.GetString("branch_id") {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vehicle stock can only be added to your assigned branch"})
		return
	}
	if err := h.svc.CreateVehicleItem(&req, c.GetString("user_id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Vehicle added to stock"})
}

func (h *Handler) GetStockMovements(c *gin.Context) {
	movements, err := h.svc.GetStockMovements(c.GetString("branch_id"), c.Query("from"), c.Query("to"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": movements})
}

func (h *Handler) TransferInventory(c *gin.Context) {
	var req domain.InterBranchTransferRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if c.GetString("role") != "SUPER_ADMIN" && req.FromBranchID != c.GetString("branch_id") {
		c.JSON(http.StatusForbidden, gin.H{"error": "Transfers must originate from your assigned branch"})
		return
	}

	err := h.svc.InterBranchTransfer(&req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Inter-branch inventory transfer completed successfully"})
}

func (h *Handler) GetTradeInRequests(c *gin.Context) {
	branchID := c.Query("branch_id")
	list, err := h.svc.GetTradeInRequests(branchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": list})
}

func (h *Handler) AppraiseTradeIn(c *gin.Context) {
	id := c.Param("id")
	var body struct {
		AppraisedValue float64 `json:"appraised_value" binding:"required"`
		Notes          string  `json:"notes"`
		Status         string  `json:"status"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	status := body.Status
	if status == "" {
		status = "APPRAISED"
	}

	if status != "APPRAISED" && status != "REJECTED" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Status must be APPRAISED or REJECTED"})
		return
	}
	err := h.svc.UpdateTradeInAppraisal(id, body.AppraisedValue, body.Notes, status, c.GetString("branch_id"), c.GetString("user_id"))
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Trade-in request not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Trade-in appraisal updated successfully"})
}

func (h *Handler) GetInstallments(c *gin.Context) {
	branchID := c.Query("branch_id")
	apps, err := h.svc.GetInstallmentApps(branchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": apps})
}

func (h *Handler) UpdateInstallmentStatus(c *gin.Context) {
	id := c.Param("id")
	var body struct {
		Status string `json:"status" binding:"required"`
		Notes  string `json:"notes"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if body.Status != "UNDER_REVIEW" && body.Status != "APPROVED" && body.Status != "REJECTED" && body.Status != "DISBURSED" && body.Status != "SETTLED" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid installment status"})
		return
	}
	err := h.svc.UpdateInstallmentStatus(id, body.Status, body.Notes, c.GetString("branch_id"), c.GetString("user_id"))
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Installment application not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Installment status updated"})
}

func (h *Handler) GetInstallmentSchedules(c *gin.Context) {
	schedules, err := h.svc.GetInstallmentSchedules(c.GetString("branch_id"), c.Query("status"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": schedules})
}

func (h *Handler) RecordInstallmentPayment(c *gin.Context) {
	var body struct {
		PaymentMethod string `json:"payment_method"`
		PaidAt        string `json:"paid_at"`
	}
	_ = c.ShouldBindJSON(&body)
	if err := h.svc.RecordInstallmentPayment(c.Param("id"), c.GetString("branch_id"), c.GetString("user_id"), body.PaymentMethod, body.PaidAt); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Pending installment payment not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Installment payment recorded"})
}

func (h *Handler) SendInstallmentReminder(c *gin.Context) {
	err := h.svc.SendInstallmentReminder(c.Param("id"), c.GetString("branch_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Installment schedule not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Payment reminder sent"})
}

func (h *Handler) GetAdminUsers(c *gin.Context) {
	users, err := h.svc.GetAdminUsers()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": users})
}

func (h *Handler) CreateAdminUser(c *gin.Context) {
	var req domain.CreateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Role != domain.RoleSuperAdmin && req.Role != domain.RoleBranchAdmin && req.Role != domain.RoleStaff {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid admin role"})
		return
	}
	if req.Role != domain.RoleSuperAdmin && req.BranchID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Branch assignment is required for branch admins and staff"})
		return
	}
	user, err := h.svc.CreateAdminUser(&req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"data": user})
}

func (h *Handler) UpdateAdminUser(c *gin.Context) {
	var req domain.UpdateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Role != "" && req.Role != domain.RoleSuperAdmin && req.Role != domain.RoleBranchAdmin && req.Role != domain.RoleStaff {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid admin role"})
		return
	}
	if req.Status != "" && req.Status != "ACTIVE" && req.Status != "DISABLED" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Status must be ACTIVE or DISABLED"})
		return
	}
	if req.Password != "" && len(strings.TrimSpace(req.Password)) < 8 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "New password must be at least 8 characters"})
		return
	}
	err := h.svc.UpdateAdminUser(c.Param("id"), c.GetString("user_id"), &req)
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Admin user not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Admin user updated successfully"})
}

func (h *Handler) DeleteAdminUser(c *gin.Context) {
	err := h.svc.DeleteAdminUser(c.Param("id"), c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Admin user not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Admin user deleted or archived successfully"})
}

func (h *Handler) GetAdminCustomers(c *gin.Context) {
	list, err := h.svc.GetAdminCustomers()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": list})
}

func (h *Handler) GetAdminCustomerActivity(c *gin.Context) {
	data, err := h.svc.GetAdminCustomerActivity(c.Param("id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Customer user not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": data})
}

func (h *Handler) UpdateCustomerStatus(c *gin.Context) {
	var body struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if body.Status != "ACTIVE" && body.Status != "DISABLED" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Status must be ACTIVE or DISABLED"})
		return
	}
	err := h.svc.UpdateCustomerStatus(c.Param("id"), body.Status, c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Customer account not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Customer status updated successfully"})
}

func (h *Handler) ResetCustomerPassword(c *gin.Context) {
	var body struct {
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	err := h.svc.AdminResetCustomerPassword(c.Param("id"), body.Password, c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Customer account not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Customer password reset successfully"})
}

func (h *Handler) DeleteAdminCustomer(c *gin.Context) {
	err := h.svc.DeleteAdminCustomer(c.Param("id"), c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Customer account not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Customer account removed or suspended"})
}

func (h *Handler) GetAdminProducts(c *gin.Context) {
	branchID := c.Query("branch_id")
	list, err := h.svc.GetAdminProductsMetrics(branchID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": list})
}

func (h *Handler) CreateAdminProduct(c *gin.Context) {
	var req domain.AdminUpsertProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	prod, err := h.svc.CreateAdminProduct(&req, c.GetString("user_id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("products")
	c.JSON(http.StatusCreated, gin.H{"message": "Product created successfully", "data": prod})
}

func (h *Handler) UpdateAdminProduct(c *gin.Context) {
	var req domain.AdminUpsertProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	err := h.svc.UpdateAdminProduct(c.Param("id"), &req, c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("products")
	c.JSON(http.StatusOK, gin.H{"message": "Product updated successfully"})
}

func (h *Handler) ToggleAdminProductStatus(c *gin.Context) {
	var body struct {
		IsActive bool `json:"is_active"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	err := h.svc.ToggleAdminProductStatus(c.Param("id"), body.IsActive, c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("products")
	c.JSON(http.StatusOK, gin.H{"message": "Product visibility updated"})
}

func (h *Handler) DeleteAdminProduct(c *gin.Context) {
	archived, err := h.svc.DeleteAdminProduct(c.Param("id"), c.GetString("user_id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	h.broker.Broadcast("products")
	if archived {
		c.JSON(http.StatusOK, gin.H{
			"status":   "archived",
			"archived": true,
			"message":  "Product has existing stock or orders, so it was safely hidden from the storefront",
		})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"status":   "deleted",
		"archived": false,
		"message":  "Product permanently deleted",
	})
}

func (h *Handler) TestTelegramAlert(c *gin.Context) {
	var body struct {
		Message string `json:"message" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.svc.SendTelegramTest(body.Message); err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "Telegram test message sent successfully",
		"status":  "ok",
	})
}

func (h *Handler) GetTelegramStatus(c *gin.Context) {
	status, err := h.svc.GetTelegramStatus()
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error(), "data": status})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": status})
}

func (h *Handler) GetNotificationLogs(c *gin.Context) {
	logs, err := h.svc.GetNotificationLogs(100)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": logs})
}

func (h *Handler) ClearNotificationLogs(c *gin.Context) {
	if err := h.svc.ClearNotificationLogs(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Notification logs cleared"})
}

func (h *Handler) ResendNotification(c *gin.Context) {
	err := h.svc.ResendNotification(c.Param("id"))
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Failed notification not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Notification resent"})
}

// Auth Middleware
func (h *Handler) AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if !strings.HasPrefix(authHeader, "Bearer ") || len(authHeader) <= len("Bearer ") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization token required"})
			return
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
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			return
		}

		userID, ok := claims["sub"].(string)
		if !ok || userID == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token subject"})
			return
		}
		role, ok := claims["role"].(string)
		if !ok || role == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token role"})
			return
		}
		c.Set("user_id", userID)
		c.Set("role", role)
		c.Next()
	}
}

func (h *Handler) ActiveAdminMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		user, err := h.svc.GetUserByID(c.GetString("user_id"))
		if errors.Is(err, sql.ErrNoRows) {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Admin account no longer exists"})
			return
		}
		if err != nil {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{"error": "Unable to verify admin account"})
			return
		}
		if !applyAdminIdentity(c, user) {
			return
		}
		c.Next()
	}
}

func applyAdminIdentity(c *gin.Context, user *domain.User) bool {
	if user.Status != "ACTIVE" {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Admin account is disabled"})
		return false
	}
	if user.Role != domain.RoleSuperAdmin && user.Role != domain.RoleBranchAdmin && user.Role != domain.RoleStaff {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Admin access required"})
		return false
	}
	c.Set("user_id", user.ID)
	c.Set("role", string(user.Role))
	if user.BranchID != nil && *user.BranchID != "" {
		branchID := *user.BranchID
		requestedBranchID := c.Query("branch_id")
		if user.Role != domain.RoleSuperAdmin && requestedBranchID != "" && requestedBranchID != branchID {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access is limited to your assigned branch"})
			return false
		}
		if user.Role != domain.RoleSuperAdmin {
			c.Set("branch_id", branchID)
			query := c.Request.URL.Query()
			query.Set("branch_id", branchID)
			c.Request.URL.RawQuery = query.Encode()
		}
	} else if user.Role != domain.RoleSuperAdmin {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "A branch assignment is required"})
		return false
	}
	return true
}

func (h *Handler) RequireRoles(roles ...string) gin.HandlerFunc {
	allowed := make(map[string]struct{}, len(roles))
	for _, role := range roles {
		allowed[role] = struct{}{}
	}
	return func(c *gin.Context) {
		if _, ok := allowed[c.GetString("role")]; !ok {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Insufficient permissions"})
			return
		}
		c.Next()
	}
}

type gzipResponseWriter struct {
	gin.ResponseWriter
	writer io.Writer
}

func (g *gzipResponseWriter) Write(data []byte) (int, error) {
	return g.writer.Write(data)
}

func (g *gzipResponseWriter) WriteString(s string) (int, error) {
	return g.writer.Write([]byte(s))
}

func gzipMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if strings.Contains(c.Request.URL.Path, "/events") ||
			!strings.Contains(c.GetHeader("Accept-Encoding"), "gzip") {
			c.Next()
			return
		}
		gz, err := gzip.NewWriterLevel(c.Writer, gzip.BestSpeed)
		if err != nil {
			c.Next()
			return
		}
		defer gz.Close()

		c.Header("Content-Encoding", "gzip")
		c.Header("Vary", "Accept-Encoding")
		c.Writer.Header().Del("Content-Length")
		c.Writer = &gzipResponseWriter{ResponseWriter: c.Writer, writer: gz}
		c.Next()
	}
}

func publicCacheMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.Method == http.MethodGet {
			p := c.Request.URL.Path
			if strings.HasPrefix(p, "/api/v1/vehicles") ||
				strings.HasPrefix(p, "/api/v1/branches") ||
				strings.HasPrefix(p, "/api/v1/site-content") ||
				strings.HasPrefix(p, "/api/v1/banners") ||
				strings.HasPrefix(p, "/api/v1/categories") ||
				strings.HasPrefix(p, "/api/v1/featured-cards") ||
				strings.HasPrefix(p, "/api/v1/testimonials") {
				c.Header("Cache-Control", "public, max-age=30, stale-while-revalidate=60")
			}
		}
		c.Next()
	}
}
