//
// Page Response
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

package responses

import (
	"encoding/json"
	"time"

	"github.com/OutClimb/OutClimb/internal/app/models"
)

type PageRequestPublic struct {
	Name           string                     `json:"name"`
	Slug           string                     `json:"slug"`
	PublishedAt    *time.Time                 `json:"publishedAt"`
	OgTitle        string                     `json:"ogTitle"`
	OgDescription  string                     `json:"ogDescription"`
	OgImageAssetID *uint                      `json:"ogImageAssetId"`
	OgImageAltText string                     `json:"ogImageAltText"`
	Sections       []PageSectionRequestPublic `json:"sections"`
}

type PageSectionRequestPublic struct {
	Theme         string                   `json:"theme"`
	Layout        string                   `json:"layout"`
	BottomDivider string                   `json:"bottomDivider"`
	Blocks        []PageBlockRequestPublic `json:"blocks"`
	Name          string                   `json:"name"`
}

type PageBlockRequestPublic struct {
	ColumnIndex    int             `json:"columnIndex"`
	Type           string          `json:"type"`
	AssetID        *uint           `json:"assetId"`
	HighResAssetID *uint           `json:"highResAssetId"`
	FormID         *uint           `json:"formId"`
	Options        json.RawMessage `json:"options"`
}

func (r *PageRequestPublic) Internalize() models.PageInternal {
	page := models.PageInternal{
		Name:           r.Name,
		Slug:           r.Slug,
		PublishedAt:    r.PublishedAt,
		OgTitle:        r.OgTitle,
		OgDescription:  r.OgDescription,
		OgImageAssetID: r.OgImageAssetID,
		OgImageAltText: r.OgImageAltText,
		Sections:       make([]models.PageSectionInternal, len(r.Sections)),
	}

	for i, section := range r.Sections {
		page.Sections[i] = section.Internalize()
	}

	return page
}

func (r *PageSectionRequestPublic) Internalize() models.PageSectionInternal {
	section := models.PageSectionInternal{
		Theme:         r.Theme,
		Layout:        r.Layout,
		BottomDivider: r.BottomDivider,
		Blocks:        make([]models.PageBlockInternal, len(r.Blocks)),
		Name:          r.Name,
	}

	for i, block := range r.Blocks {
		section.Blocks[i] = models.PageBlockInternal{
			ColumnIndex:    block.ColumnIndex,
			Type:           block.Type,
			AssetID:        block.AssetID,
			HighResAssetID: block.HighResAssetID,
			FormID:         block.FormID,
			Options:        block.Options,
		}
	}

	return section
}

type PageSummaryResponsePublic struct {
	ID          uint       `json:"id"`
	Name        string     `json:"name"`
	Slug        string     `json:"slug"`
	PublishedAt *time.Time `json:"publishedAt"`
}

func (p *PageSummaryResponsePublic) Publicize(page *models.PageInternal) {
	p.ID = page.ID
	p.Name = page.Name
	p.Slug = page.Slug
	p.PublishedAt = page.PublishedAt
}

type pageOgImageResponsePublic struct {
	AssetID uint   `json:"assetId"`
	URL     string `json:"url"`
	AltText string `json:"altText"`
}

type PageResponsePublic struct {
	ID            uint                        `json:"id"`
	Name          string                      `json:"name"`
	Slug          string                      `json:"slug"`
	PublishedAt   *time.Time                  `json:"publishedAt"`
	OgTitle       string                      `json:"ogTitle"`
	OgDescription string                      `json:"ogDescription"`
	OgImage       *pageOgImageResponsePublic  `json:"ogImage"`
	Sections      []PageSectionResponsePublic `json:"sections"`
}

type PageSectionResponsePublic struct {
	Theme         string                    `json:"theme"`
	Layout        string                    `json:"layout"`
	BottomDivider string                    `json:"bottomDivider"`
	Blocks        []PageBlockResponsePublic `json:"blocks"`
	Name          string                    `json:"name"`
}

type pageBlockImageResponsePublic struct {
	AssetID        uint   `json:"assetId"`
	URL            string `json:"url"`
	HighResAssetID *uint  `json:"highResAssetId"`
	HighResURL     string `json:"highResUrl"`
}

type pageBlockFormResponsePublic struct {
	ID   uint   `json:"id"`
	Slug string `json:"slug"`
}

type PageBlockResponsePublic struct {
	ColumnIndex int                           `json:"columnIndex"`
	Type        string                        `json:"type"`
	Image       *pageBlockImageResponsePublic `json:"image"`
	Form        *pageBlockFormResponsePublic  `json:"form"`
	Options     json.RawMessage               `json:"options"`
}

func (p *PageResponsePublic) Publicize(page *models.PageInternal) {
	p.ID = page.ID
	p.Name = page.Name
	p.Slug = page.Slug
	p.PublishedAt = page.PublishedAt
	p.OgTitle = page.OgTitle
	p.OgDescription = page.OgDescription
	if page.OgImageAssetID != nil {
		p.OgImage = &pageOgImageResponsePublic{
			AssetID: *page.OgImageAssetID,
			URL:     page.OgImageURL,
			AltText: page.OgImageAltText,
		}
	}

	p.Sections = make([]PageSectionResponsePublic, len(page.Sections))
	for i, section := range page.Sections {
		p.Sections[i].Publicize(&section)
	}
}

func (s *PageSectionResponsePublic) Publicize(section *models.PageSectionInternal) {
	s.Theme = section.Theme
	s.Layout = section.Layout
	s.BottomDivider = section.BottomDivider
	s.Name = section.Name

	s.Blocks = make([]PageBlockResponsePublic, len(section.Blocks))
	for i, block := range section.Blocks {
		s.Blocks[i].Publicize(&block)
	}
}

func (b *PageBlockResponsePublic) Publicize(block *models.PageBlockInternal) {
	b.ColumnIndex = block.ColumnIndex
	b.Type = block.Type
	b.Options = block.Options

	if block.AssetID != nil {
		b.Image = &pageBlockImageResponsePublic{
			AssetID:        *block.AssetID,
			URL:            block.AssetURL,
			HighResAssetID: block.HighResAssetID,
			HighResURL:     block.HighResAssetURL,
		}
	}

	if block.FormID != nil {
		b.Form = &pageBlockFormResponsePublic{
			ID:   *block.FormID,
			Slug: block.FormSlug,
		}
	}
}
