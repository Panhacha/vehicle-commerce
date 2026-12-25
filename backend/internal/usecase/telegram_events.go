package usecase

import (
	"fmt"
	"strings"
	"time"
)

// NotifyTeam dispatches a formatted alert message to the configured Telegram
// team group asynchronously so API responses stay fast.
func (s *Service) NotifyTeam(eventType, refID, message string) {
	if s == nil || s.bot == nil {
		return
	}
	go func() {
		err := s.bot.SendTestMessage(message)
		s.logNotification(eventType, refID, err)
	}()
}

func khTimestamp() string {
	loc, err := time.LoadLocation("Asia/Phnom_Penh")
	if err != nil {
		loc = time.FixedZone("ICT", 7*3600)
	}
	return time.Now().In(loc).Format("2006-01-02 15:04:05")
}

func (s *Service) NotifyNewCustomer(userID, fullName, phone, email, ip string) {
	msg := fmt.Sprintf(
		"👤 *New User Registered*\n"+
			"• Name: %s\n"+
			"• Phone: %s\n"+
			"• Email: %s\n"+
			"• IP: %s\n"+
			"• Time: %s",
		fallbackDash(fullName),
		fallbackDash(phone),
		fallbackDash(email),
		fallbackDash(ip),
		khTimestamp(),
	)
	s.NotifyTeam("NEW_USER_REGISTER", userID, msg)
}

func (s *Service) NotifyCustomerLogin(userID, fullName, identifier, method, ip string) {
	msg := fmt.Sprintf(
		"🔐 *User Signed In (%s)*\n"+
			"• Name: %s\n"+
			"• Account: %s\n"+
			"• IP: %s\n"+
			"• Time: %s",
		fallbackDash(method),
		fallbackDash(fullName),
		fallbackDash(identifier),
		fallbackDash(ip),
		khTimestamp(),
	)
	s.NotifyTeam("USER_LOGIN", userID, msg)
}

func (s *Service) NotifyPasswordReset(email, ip string) {
	msg := fmt.Sprintf(
		"🔑 *Customer Password Reset (OTP)*\n"+
			"• Email: %s\n"+
			"• IP: %s\n"+
			"• Time: %s",
		fallbackDash(email),
		fallbackDash(ip),
		khTimestamp(),
	)
	s.NotifyTeam("PASSWORD_RESET", email, msg)
}

func (s *Service) NotifyContactMessage(msgID, accountName, accountEmail, name, phone, branchName, topic, message string) {
	body := strings.TrimSpace(message)
	if len(body) > 300 {
		body = body[:300] + "..."
	}
	accountLabel := "Guest (Not logged in)"
	accName := strings.TrimSpace(accountName)
	accEmail := strings.TrimSpace(accountEmail)
	if accName != "" && accEmail != "" {
		accountLabel = fmt.Sprintf("%s (%s)", accName, accEmail)
	} else if accName != "" {
		accountLabel = accName
	} else if accEmail != "" {
		accountLabel = accEmail
	}
	text := fmt.Sprintf(
		"📩 *New Contact Inquiry*\n"+
			"• Account: %s\n"+
			"• Name: %s\n"+
			"• Phone: %s\n"+
			"• Showroom: %s\n"+
			"• Topic: %s\n"+
			"• Message: %s\n"+
			"• Time: %s",
		accountLabel,
		fallbackDash(name),
		fallbackDash(phone),
		fallbackDash(branchName),
		fallbackDash(topic),
		fallbackDash(body),
		khTimestamp(),
	)
	s.NotifyTeam("NEW_CONTACT_MESSAGE", msgID, text)
}

func (s *Service) NotifyConfirmedOrder(orderID string) {
	if s == nil || s.bot == nil || s.repo == nil || strings.TrimSpace(orderID) == "" {
		return
	}
	go func() {
		order, err := s.repo.GetOrderByReference(strings.TrimSpace(orderID), "")
		if err != nil || order == nil {
			return
		}
		branchName := order.BranchName
		if strings.TrimSpace(branchName) == "" {
			branchName = "Branch"
		}
		s.logNotification("ORDER_CONFIRMED", order.OrderNo, s.bot.NotifyNewOrder(order, branchName))
	}()
}

func fallbackDash(v string) string {
	if strings.TrimSpace(v) == "" {
		return "-"
	}
	return strings.TrimSpace(v)
}

