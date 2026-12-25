package usecase

import "vehicle-commerce/backend/internal/repository"

func (s *Service) GetAboutBannerMedia() (repository.AboutBannerMedia, error) {
	return s.repo.GetAboutBannerMedia()
}

func (s *Service) SaveAboutBannerMedia(m repository.AboutBannerMedia) (repository.AboutBannerMedia, error) {
	return s.repo.SaveAboutBannerMedia(m)
}

