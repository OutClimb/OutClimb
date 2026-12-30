//
// Page Store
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
	"errors"
	"time"

	"gorm.io/gorm"
)

var ErrPageNotFound = errors.New("page not found")

type Page struct {
	StandardAudit
	Name           string
	Slug           string
	PublishedAt    *time.Time
	OgTitle        string
	OgDescription  string
	OgImageAssetID *uint
	OgImage        *Asset `gorm:"foreignKey:OgImageAssetID"`
	OgImageAltText string
	Sections       []PageSection
}

type PageSection struct {
	ID            uint `gorm:"primarykey"`
	PageID        uint
	Position      int
	Theme         string
	Layout        string
	BottomDivider string
	Blocks        []PageBlock
	Name          string
}

type PageBlock struct {
	ID             uint `gorm:"primarykey"`
	PageSectionID  uint
	ColumnIndex    int
	Type           string
	AssetID        *uint
	Asset          *Asset `gorm:"foreignKey:AssetID"`
	HighResAssetID *uint
	HighResAsset   *Asset `gorm:"foreignKey:HighResAssetID"`
	FormID         *uint
	Form           *Form  `gorm:"foreignKey:FormID"`
	Options        string `gorm:"type:jsonb"`
}

func (s *storeLayer) CreatePage(createdBy string, page Page) (*Page, error) {
	pageToCreate := Page{
		Name:           page.Name,
		Slug:           page.Slug,
		PublishedAt:    page.PublishedAt,
		OgTitle:        page.OgTitle,
		OgDescription:  page.OgDescription,
		OgImageAssetID: page.OgImageAssetID,
		OgImageAltText: page.OgImageAltText,
	}
	pageToCreate.CreatedBy = createdBy
	pageToCreate.UpdatedBy = createdBy

	err := s.db.Transaction(func(tx *gorm.DB) error {
		if result := tx.Create(&pageToCreate); result.Error != nil {
			return result.Error
		}

		return replacePageSections(tx, pageToCreate.ID, page.Sections)
	})
	if err != nil {
		return nil, err
	}

	return s.GetPage(pageToCreate.ID)
}

func (s *storeLayer) DeletePage(id uint) error {
	result := s.db.Delete(&Page{}, id)
	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return ErrPageNotFound
	}

	return nil
}

func (s *storeLayer) GetAllPages() (*[]Page, error) {
	pages := []Page{}

	if result := s.db.Order("slug").Find(&pages); result.Error != nil {
		return &[]Page{}, result.Error
	}

	return &pages, nil
}

func (s *storeLayer) GetPage(id uint) (*Page, error) {
	page := Page{}

	if result := preloadPageContent(s.db).First(&page, id); result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return &Page{}, ErrPageNotFound
		}
		return &Page{}, result.Error
	}

	return &page, nil
}

func (s *storeLayer) GetPageWithSlug(slug string) (*Page, error) {
	page := Page{}

	if result := preloadPageContent(s.db).Where("slug = ?", slug).First(&page); result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return &Page{}, ErrPageNotFound
		}
		return &Page{}, result.Error
	}

	return &page, nil
}

func (s *storeLayer) UpdatePage(id uint, updatedBy string, page Page) (*Page, error) {
	storedPage, err := s.GetPage(id)
	if err != nil {
		return nil, err
	}

	storedPage.UpdatedBy = updatedBy
	storedPage.Name = page.Name
	storedPage.Slug = page.Slug
	storedPage.PublishedAt = page.PublishedAt
	storedPage.OgTitle = page.OgTitle
	storedPage.OgDescription = page.OgDescription
	storedPage.OgImageAssetID = page.OgImageAssetID
	storedPage.OgImageAltText = page.OgImageAltText

	err = s.db.Transaction(func(tx *gorm.DB) error {
		if result := tx.Omit("OgImage", "Sections").Save(storedPage); result.Error != nil {
			return result.Error
		}

		return replacePageSections(tx, id, page.Sections)
	})
	if err != nil {
		return nil, err
	}

	return s.GetPage(id)
}

func replacePageSections(tx *gorm.DB, pageID uint, sections []PageSection) error {
	if result := tx.Where("page_id = ?", pageID).Delete(&PageSection{}); result.Error != nil {
		return result.Error
	}

	for position, section := range sections {
		sectionToCreate := PageSection{
			PageID:        pageID,
			Position:      position,
			Theme:         section.Theme,
			Layout:        section.Layout,
			BottomDivider: section.BottomDivider,
			Name:          section.Name,
		}
		if result := tx.Create(&sectionToCreate); result.Error != nil {
			return result.Error
		}

		if err := createPageBlocks(tx, sectionToCreate.ID, section.Blocks); err != nil {
			return err
		}
	}

	return nil
}

func createPageBlocks(tx *gorm.DB, sectionID uint, blocks []PageBlock) error {
	if len(blocks) == 0 {
		return nil
	}

	blocksToCreate := make([]PageBlock, len(blocks))
	for i, block := range blocks {
		blocksToCreate[i] = PageBlock{
			PageSectionID:  sectionID,
			ColumnIndex:    block.ColumnIndex,
			Type:           block.Type,
			AssetID:        block.AssetID,
			HighResAssetID: block.HighResAssetID,
			FormID:         block.FormID,
			Options:        block.Options,
		}
	}

	return tx.Create(&blocksToCreate).Error
}

func preloadPageContent(db *gorm.DB) *gorm.DB {
	return db.
		Preload("OgImage").
		Preload("Sections", orderPageSectionsByPosition).
		Preload("Sections.Blocks", orderPageBlocksByColumn).
		Preload("Sections.Blocks.Asset").
		Preload("Sections.Blocks.HighResAsset").
		Preload("Sections.Blocks.Form")
}

func orderPageSectionsByPosition(db *gorm.DB) *gorm.DB {
	return db.Order("position")
}

func orderPageBlocksByColumn(db *gorm.DB) *gorm.DB {
	return db.Order("column_index")
}
