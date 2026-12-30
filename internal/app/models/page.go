//
// Page Model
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

package models

import (
	"encoding/json"
	"time"

	"github.com/OutClimb/OutClimb/internal/store"
)

type PageInternal struct {
	ID             uint
	Name           string
	Slug           string
	PublishedAt    *time.Time
	OgTitle        string
	OgDescription  string
	OgImageAssetID *uint
	OgImageURL     string
	OgImageType    string
	OgImageAltText string
	Sections       []PageSectionInternal
}

type PageSectionInternal struct {
	Theme         string
	Layout        string
	BottomDivider string
	Blocks        []PageBlockInternal
	Name          string
}

type PageBlockInternal struct {
	ColumnIndex     int
	Type            string
	AssetID         *uint
	AssetURL        string
	HighResAssetID  *uint
	HighResAssetURL string
	FormID          *uint
	FormSlug        string
	Options         json.RawMessage
}

func (p *PageInternal) Internalize(page *store.Page) {
	p.ID = page.ID
	p.Name = page.Name
	p.Slug = page.Slug
	p.PublishedAt = page.PublishedAt
	p.OgTitle = page.OgTitle
	p.OgDescription = page.OgDescription
	p.OgImageAssetID = page.OgImageAssetID
	p.OgImageAltText = page.OgImageAltText

	p.Sections = make([]PageSectionInternal, len(page.Sections))
	for i, section := range page.Sections {
		p.Sections[i].Internalize(&section)
	}
}

func (s *PageSectionInternal) Internalize(section *store.PageSection) {
	s.Theme = section.Theme
	s.Layout = section.Layout
	s.BottomDivider = section.BottomDivider
	s.Name = section.Name

	s.Blocks = make([]PageBlockInternal, len(section.Blocks))
	for i, block := range section.Blocks {
		s.Blocks[i].Internalize(&block)
	}
}

func (b *PageBlockInternal) Internalize(block *store.PageBlock) {
	b.ColumnIndex = block.ColumnIndex
	b.Type = block.Type
	b.AssetID = block.AssetID
	b.HighResAssetID = block.HighResAssetID
	b.Options = json.RawMessage(block.Options)

	if block.Form != nil {
		b.FormID = block.FormID
		b.FormSlug = block.Form.Slug
	}
}
