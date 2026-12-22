package usecase

import (
	"fmt"
	"strings"

	"vehicle-commerce/backend/internal/repository"

	"github.com/google/uuid"
)

func (s *Service) GetTestimonials(onlyActive bool) ([]repository.TestimonialRecord, error) {
	items, err := s.repo.GetTestimonials()
	if err != nil {
		return nil, err
	}
	if !onlyActive {
		return items, nil
	}
	active := make([]repository.TestimonialRecord, 0, len(items))
	for _, item := range items {
		if item.Active {
			active = append(active, item)
		}
	}
	return active, nil
}

func (s *Service) SaveTestimonials(items []repository.TestimonialRecord) ([]repository.TestimonialRecord, error) {
	cleaned := make([]repository.TestimonialRecord, 0, len(items))
	for _, item := range items {
		name := strings.TrimSpace(item.Name)
		if name == "" {
			return nil, fmt.Errorf("customer name is required for every testimonial")
		}
		quoteKM := strings.TrimSpace(item.QuoteKM)
		quoteEN := strings.TrimSpace(item.QuoteEN)
		if quoteKM == "" && quoteEN == "" {
			return nil, fmt.Errorf("quote text is required for %s", name)
		}
		if quoteKM == "" {
			quoteKM = quoteEN
		}
		if quoteEN == "" {
			quoteEN = quoteKM
		}

		id := strings.TrimSpace(item.ID)
		if id == "" {
			id = uuid.NewString()
		}

		rating := item.Rating
		if rating < 1 {
			rating = 1
		} else if rating > 5 {
			rating = 5
		}

		cleaned = append(cleaned, repository.TestimonialRecord{
			ID:      id,
			Name:    name,
			RoleKM:  strings.TrimSpace(item.RoleKM),
			RoleEN:  strings.TrimSpace(item.RoleEN),
			QuoteKM: quoteKM,
			QuoteEN: quoteEN,
			Avatar:  strings.TrimSpace(item.Avatar),
			Rating:  rating,
			Active:  item.Active,
		})
	}

	if err := s.repo.SaveTestimonials(cleaned); err != nil {
		return nil, err
	}
	return cleaned, nil
}

