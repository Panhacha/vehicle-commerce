package usecase

import "vehicle-commerce/backend/internal/repository"

func (s *Service) GetHeroBanners(onlyActive bool) ([]repository.HeroBannerRecord, error) {
	var items []repository.HeroBannerRecord
	var err error
	if s.repo == nil {
		items = repository.DefaultHeroBanners()
	} else {
		items, err = s.repo.GetHeroBanners()
		if err != nil {
			return nil, err
		}
	}
	if !onlyActive {
		return items, nil
	}
	filtered := make([]repository.HeroBannerRecord, 0, len(items))
	for _, item := range items {
		if item.Active {
			filtered = append(filtered, item)
		}
	}
	if len(filtered) == 0 {
		return repository.DefaultHeroBanners(), nil
	}
	return filtered, nil
}

func (s *Service) SaveHeroBanners(items []repository.HeroBannerRecord) ([]repository.HeroBannerRecord, error) {
	if s.repo == nil {
		return items, nil
	}
	return s.repo.SaveHeroBanners(items)
}

