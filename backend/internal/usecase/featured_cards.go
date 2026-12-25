package usecase

import "vehicle-commerce/backend/internal/repository"

func (s *Service) GetHomeFeaturedCards(onlyActive bool) ([]repository.HomeFeaturedCardRecord, error) {
	if s.repo == nil {
		return []repository.HomeFeaturedCardRecord{}, nil
	}
	items, err := s.repo.GetHomeFeaturedCards()
	if err != nil {
		return nil, err
	}
	if !onlyActive {
		return items, nil
	}
	filtered := make([]repository.HomeFeaturedCardRecord, 0, len(items))
	for _, it := range items {
		if it.Active {
			filtered = append(filtered, it)
		}
	}
	return filtered, nil
}

func (s *Service) SaveHomeFeaturedCards(items []repository.HomeFeaturedCardRecord) ([]repository.HomeFeaturedCardRecord, error) {
	if s.repo == nil {
		return items, nil
	}
	return s.repo.SaveHomeFeaturedCards(items)
}

