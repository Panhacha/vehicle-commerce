package usecase

import "vehicle-commerce/backend/internal/repository"

func (s *Service) GetContactPageInfo() (repository.ContactPageInfo, error) {
	if s.repo == nil {
		return repository.DefaultContactPageInfo(), nil
	}
	return s.repo.GetContactPageInfo()
}

func (s *Service) SaveContactPageInfo(info repository.ContactPageInfo) (repository.ContactPageInfo, error) {
	if s.repo == nil {
		return info, nil
	}
	return s.repo.SaveContactPageInfo(info)
}

func (s *Service) GetContactMessages() ([]repository.ContactMessage, error) {
	if s.repo == nil {
		return []repository.ContactMessage{}, nil
	}
	return s.repo.GetContactMessages()
}

func (s *Service) SaveContactMessages(items []repository.ContactMessage) error {
	if s.repo == nil {
		return nil
	}
	return s.repo.SaveContactMessages(items)
}

func (s *Service) AddContactMessage(msg repository.ContactMessage) (repository.ContactMessage, error) {
	if s.repo == nil {
		return msg, nil
	}
	return s.repo.AddContactMessage(msg)
}

