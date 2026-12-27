//
// Navigation Link DB Object
// Copyright 2026 OutClimb
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// 	http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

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
