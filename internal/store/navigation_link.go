package store

import (
	"time"

	"gorm.io/gorm"
)

type NavigationLink struct {
	ID        uint `gorm:"primarykey"`
	CreatedAt time.Time
	CreatedBy string
	Menu      string
	Position  int
	Label     string
	URL       string
}

func (s *storeLayer) GetAllNavigationLinks() (*[]NavigationLink, error) {
	links := []NavigationLink{}

	if result := s.db.Order("menu, position").Find(&links); result.Error != nil {
		return &[]NavigationLink{}, result.Error
	}

	return &links, nil
}

func (s *storeLayer) ReplaceNavigationLinks(links []NavigationLink) error {
	return s.db.Transaction(func(tx *gorm.DB) error {
		if result := tx.Where("1 = 1").Delete(&NavigationLink{}); result.Error != nil {
			return result.Error
		}

		if len(links) == 0 {
			return nil
		}

		return tx.Create(&links).Error
	})
}
