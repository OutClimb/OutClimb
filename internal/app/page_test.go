//
// Page Logic Tests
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

package app

import (
	"encoding/json"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/store"
)

const (
	homepageID     uint = 1
	aboutPageID    uint = 2
	knownFormID    uint = 5
	unknownFormID  uint = 55
	unknownAssetID uint = 99
)

type fakePageStore struct {
	store.StoreLayer
	pagesByID     map[uint]store.Page
	knownAssets   map[uint]bool
	knownForms    map[uint]bool
	savedPage     *store.Page
	deletedPageID uint
}

func (f *fakePageStore) GetAsset(id uint) (*store.Asset, error) {
	if !f.knownAssets[id] {
		return &store.Asset{}, store.ErrAssetNotFound
	}

	return &store.Asset{}, nil
}

func (f *fakePageStore) FormExists(id uint) (bool, error) {
	return f.knownForms[id], nil
}

func (f *fakePageStore) GetPage(id uint) (*store.Page, error) {
	page, found := f.pagesByID[id]
	if !found {
		return &store.Page{}, store.ErrPageNotFound
	}

	return &page, nil
}

func (f *fakePageStore) GetPageWithSlug(slug string) (*store.Page, error) {
	for _, page := range f.pagesByID {
		if page.Slug == slug {
			return &page, nil
		}
	}

	return &store.Page{}, store.ErrPageNotFound
}

func (f *fakePageStore) CreatePage(createdBy string, page store.Page) (*store.Page, error) {
	f.savedPage = &page
	return f.savedPage, nil
}

func (f *fakePageStore) UpdatePage(id uint, updatedBy string, page store.Page) (*store.Page, error) {
	page.ID = id
	f.savedPage = &page
	return f.savedPage, nil
}

func (f *fakePageStore) DeletePage(id uint) error {
	f.deletedPageID = id
	return nil
}

func newStoredPage(id uint, name, slug string, publishedAt *time.Time) store.Page {
	page := store.Page{Name: name, Slug: slug, PublishedAt: publishedAt}
	page.ID = id
	return page
}

func newPageTestStore() *fakePageStore {
	publishedAt := time.Date(2026, time.January, 1, 12, 0, 0, 0, time.UTC)

	return &fakePageStore{
		pagesByID: map[uint]store.Page{
			homepageID:  newStoredPage(homepageID, "Home", homepageSlug, &publishedAt),
			aboutPageID: newStoredPage(aboutPageID, "About Us", "about-us", &publishedAt),
		},
		knownAssets: map[uint]bool{knownAssetID: true, knownHighResAssetID: true},
		knownForms:  map[uint]bool{knownFormID: true},
	}
}

func newPageBlock(columnIndex int, blockType string, options string) models.PageBlockInternal {
	return models.PageBlockInternal{ColumnIndex: columnIndex, Type: blockType, Options: json.RawMessage(options)}
}

func newValidPageInput() models.PageInternal {
	publishedAt := time.Date(2026, time.December, 1, 12, 0, 0, 0, time.UTC)
	assetID := knownAssetID

	return models.PageInternal{
		Name:           "Community",
		Slug:           "community",
		PublishedAt:    &publishedAt,
		OgImageAssetID: &assetID,
		OgImageAltText: "Climbers at the gym",
		Sections: []models.PageSectionInternal{{
			Theme:         pageThemePrimary,
			Layout:        pageLayoutTwoColumnEven,
			BottomDivider: pageBottomDividerWave,
			Blocks: []models.PageBlockInternal{
				newPageBlock(0, pageBlockTypeRichText, `{"body":"Welcome"}`),
				newPageBlock(1, pageBlockTypeUpcomingEvents, `{"count":3}`),
			},
		}},
	}
}

func createPageFromInput(app *appLayer, page models.PageInternal) (*models.PageInternal, error) {
	return app.CreatePage(&models.UserInternal{Username: "tester"}, page)
}

func updatePageFromInput(app *appLayer, id uint, page models.PageInternal) (*models.PageInternal, error) {
	return app.UpdatePage(&models.UserInternal{Username: "tester"}, id, page)
}

func replaceFirstBlock(page *models.PageInternal, block models.PageBlockInternal) {
	page.Sections[0].Blocks[0] = block
}

func TestFindPageSlugProblem(t *testing.T) {
	tests := map[string]bool{
		"":                             false,
		"about-us":                     false,
		"about-us/team":                false,
		"programs/2026/youth-climbing": false,
		"about/blog":                   false,
		"blog":                         true,
		"events/archive":               true,
		"manage":                       true,
		"api":                          true,
		"About-Us":                     true,
		"about_us":                     true,
		"about--us":                    true,
		"-about":                       true,
		"about//team":                  true,
		"about/team/":                  true,
		"about.html":                   true,
		strings.Repeat("a", 256):       true,
		strings.Repeat("a", 255):       false,
	}

	for slug, wantProblem := range tests {
		gotProblem := findPageSlugProblem(slug) != ""
		if gotProblem != wantProblem {
			t.Errorf("findPageSlugProblem(%q) problem = %v, want %v", slug, gotProblem, wantProblem)
		}
	}
}

func TestCreatePageValidation(t *testing.T) {
	knownHighResID := knownHighResAssetID
	unknownAsset := unknownAssetID
	knownForm := knownFormID
	unknownForm := unknownFormID
	knownAsset := knownAssetID

	imageBlock := newPageBlock(0, pageBlockTypeImage, `{"altText":"A climber"}`)
	imageBlock.AssetID = &knownAsset

	tests := []struct {
		name    string
		mutate  func(*models.PageInternal)
		wantErr error
	}{
		{"valid", func(*models.PageInternal) {}, nil},
		{"draft", func(page *models.PageInternal) { page.PublishedAt = nil }, nil},
		{"missing name", func(page *models.PageInternal) { page.Name = "  " }, ErrInvalidPage},
		{"reserved slug", func(page *models.PageInternal) { page.Slug = "blog" }, ErrInvalidPage},
		{"slug used by another page", func(page *models.PageInternal) { page.Slug = "about-us" }, ErrInvalidPage},
		{"second homepage", func(page *models.PageInternal) { page.Slug = "" }, ErrInvalidPage},
		{"og image without alt text", func(page *models.PageInternal) { page.OgImageAltText = "" }, ErrInvalidPage},
		{"unknown og image", func(page *models.PageInternal) { page.OgImageAssetID = &unknownAsset }, ErrInvalidPage},
		{"no og image", func(page *models.PageInternal) { page.OgImageAssetID = nil; page.OgImageAltText = "" }, nil},
		{"no sections", func(page *models.PageInternal) { page.Sections = nil }, nil},
		{"empty columns", func(page *models.PageInternal) { page.Sections[0].Blocks = nil }, nil},
		{"unknown theme", func(page *models.PageInternal) { page.Sections[0].Theme = "neon" }, ErrInvalidPage},
		{"unknown layout", func(page *models.PageInternal) { page.Sections[0].Layout = "five_column" }, ErrInvalidPage},
		{"unknown bottom divider", func(page *models.PageInternal) { page.Sections[0].BottomDivider = "zigzag" }, ErrInvalidPage},
		{"negative column", func(page *models.PageInternal) { page.Sections[0].Blocks[0].ColumnIndex = -1 }, ErrInvalidPage},
		{"two blocks in one column", func(page *models.PageInternal) { page.Sections[0].Blocks[1].ColumnIndex = 0 }, ErrInvalidPage},
		{"unknown block type", func(page *models.PageInternal) { replaceFirstBlock(page, newPageBlock(0, "video", `{}`)) }, ErrInvalidPage},
		{"rich text without body", func(page *models.PageInternal) {
			replaceFirstBlock(page, newPageBlock(0, pageBlockTypeRichText, `{"body":" "}`))
		}, ErrInvalidPage},
		{"unknown option", func(page *models.PageInternal) {
			replaceFirstBlock(page, newPageBlock(0, pageBlockTypeRichText, `{"body":"Hi","color":"red"}`))
		}, ErrInvalidPage},
		{"malformed options", func(page *models.PageInternal) {
			replaceFirstBlock(page, newPageBlock(0, pageBlockTypeRichText, `{"body":`))
		}, ErrInvalidPage},
		{"image", func(page *models.PageInternal) { replaceFirstBlock(page, imageBlock) }, nil},
		{"image with high res", func(page *models.PageInternal) {
			block := imageBlock
			block.HighResAssetID = &knownHighResID
			replaceFirstBlock(page, block)
		}, nil},
		{"image without asset", func(page *models.PageInternal) {
			replaceFirstBlock(page, newPageBlock(0, pageBlockTypeImage, `{"altText":"A climber"}`))
		}, ErrInvalidPage},
		{"image without alt text", func(page *models.PageInternal) {
			block := imageBlock
			block.Options = json.RawMessage(`{}`)
			replaceFirstBlock(page, block)
		}, ErrInvalidPage},
		{"image with unknown asset", func(page *models.PageInternal) {
			block := imageBlock
			block.AssetID = &unknownAsset
			replaceFirstBlock(page, block)
		}, ErrInvalidPage},
		{"image with unknown high res asset", func(page *models.PageInternal) {
			block := imageBlock
			block.HighResAssetID = &unknownAsset
			replaceFirstBlock(page, block)
		}, ErrInvalidPage},
		{"form", func(page *models.PageInternal) {
			block := newPageBlock(0, pageBlockTypeForm, ``)
			block.FormID = &knownForm
			replaceFirstBlock(page, block)
		}, nil},
		{"form without form", func(page *models.PageInternal) { replaceFirstBlock(page, newPageBlock(0, pageBlockTypeForm, `{}`)) }, ErrInvalidPage},
		{"form with unknown form", func(page *models.PageInternal) {
			block := newPageBlock(0, pageBlockTypeForm, `{}`)
			block.FormID = &unknownForm
			replaceFirstBlock(page, block)
		}, ErrInvalidPage},
		{"latest posts", func(page *models.PageInternal) {
			replaceFirstBlock(page, newPageBlock(0, pageBlockTypeLatestPosts, `{"count":12}`))
		}, nil},
		{"latest posts count too low", func(page *models.PageInternal) {
			replaceFirstBlock(page, newPageBlock(0, pageBlockTypeLatestPosts, `{"count":0}`))
		}, ErrInvalidPage},
		{"upcoming events count too high", func(page *models.PageInternal) {
			replaceFirstBlock(page, newPageBlock(0, pageBlockTypeUpcomingEvents, `{"count":13}`))
		}, ErrInvalidPage},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			app := &appLayer{store: newPageTestStore()}
			page := newValidPageInput()
			test.mutate(&page)

			_, err := createPageFromInput(app, page)
			if !errors.Is(err, test.wantErr) {
				t.Fatalf("CreatePage() error = %v, want %v", err, test.wantErr)
			}
		})
	}
}

func TestUpdatePageDropsBlocksBeyondLayoutColumns(t *testing.T) {
	fakeStore := newPageTestStore()
	app := &appLayer{store: fakeStore}
	page := newValidPageInput()
	page.Slug = "about-us"
	page.Sections[0].Layout = pageLayoutOneColumn

	if _, err := updatePageFromInput(app, aboutPageID, page); err != nil {
		t.Fatalf("UpdatePage() unexpected error: %v", err)
	}

	savedBlocks := fakeStore.savedPage.Sections[0].Blocks
	if len(savedBlocks) != 1 || savedBlocks[0].ColumnIndex != 0 {
		t.Fatalf("expected only the first column block to be kept, got %+v", savedBlocks)
	}
}

func TestUpdatePageIgnoresInvalidBlocksBeyondLayoutColumns(t *testing.T) {
	app := &appLayer{store: newPageTestStore()}
	page := newValidPageInput()
	page.Slug = "about-us"
	page.Sections[0].Layout = pageLayoutOneColumn
	page.Sections[0].Blocks[1] = newPageBlock(1, "video", `{"bad":true}`)

	if _, err := updatePageFromInput(app, aboutPageID, page); err != nil {
		t.Fatalf("UpdatePage() unexpected error: %v", err)
	}
}

func TestUpdatePageClearsReferencesUnusedByBlockType(t *testing.T) {
	fakeStore := newPageTestStore()
	app := &appLayer{store: fakeStore}
	assetID := knownAssetID
	formID := knownFormID
	page := newValidPageInput()
	page.Slug = "about-us"
	page.Sections[0].Blocks[0].AssetID = &assetID
	page.Sections[0].Blocks[0].FormID = &formID

	if _, err := updatePageFromInput(app, aboutPageID, page); err != nil {
		t.Fatalf("UpdatePage() unexpected error: %v", err)
	}

	savedBlock := fakeStore.savedPage.Sections[0].Blocks[0]
	if savedBlock.AssetID != nil || savedBlock.FormID != nil {
		t.Fatalf("expected rich text block references to be cleared, got %+v", savedBlock)
	}
}

func TestUpdatePageKeepsItsOwnSlug(t *testing.T) {
	app := &appLayer{store: newPageTestStore()}
	page := newValidPageInput()
	page.Slug = "/about-us/"

	if _, err := updatePageFromInput(app, aboutPageID, page); err != nil {
		t.Fatalf("UpdatePage() unexpected error: %v", err)
	}
}

func TestUpdatePageMissingPage(t *testing.T) {
	app := &appLayer{store: newPageTestStore()}

	_, err := updatePageFromInput(app, 404, newValidPageInput())
	if !errors.Is(err, ErrPageNotFound) {
		t.Fatalf("UpdatePage() error = %v, want %v", err, ErrPageNotFound)
	}
}

func TestHomepageProtection(t *testing.T) {
	futureDate := time.Now().Add(24 * time.Hour)

	tests := []struct {
		name    string
		mutate  func(*models.PageInternal)
		wantErr error
	}{
		{"stays published", func(*models.PageInternal) {}, nil},
		{"slug changed", func(page *models.PageInternal) { page.Slug = "home" }, ErrInvalidPage},
		{"unpublished", func(page *models.PageInternal) { page.PublishedAt = nil }, ErrInvalidPage},
		{"scheduled", func(page *models.PageInternal) { page.PublishedAt = &futureDate }, ErrInvalidPage},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			app := &appLayer{store: newPageTestStore()}
			page := newValidPageInput()
			page.Slug = homepageSlug
			test.mutate(&page)

			_, err := updatePageFromInput(app, homepageID, page)
			if !errors.Is(err, test.wantErr) {
				t.Fatalf("UpdatePage() error = %v, want %v", err, test.wantErr)
			}
		})
	}
}

func TestDeletePage(t *testing.T) {
	tests := []struct {
		name        string
		id          uint
		wantErr     error
		wantDeleted uint
	}{
		{"homepage", homepageID, ErrInvalidPage, 0},
		{"regular page", aboutPageID, nil, aboutPageID},
		{"missing page", 404, ErrPageNotFound, 0},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			fakeStore := newPageTestStore()
			app := &appLayer{store: fakeStore}

			err := app.DeletePage(test.id)
			if !errors.Is(err, test.wantErr) {
				t.Fatalf("DeletePage() error = %v, want %v", err, test.wantErr)
			}
			if fakeStore.deletedPageID != test.wantDeleted {
				t.Fatalf("deleted page ID = %d, want %d", fakeStore.deletedPageID, test.wantDeleted)
			}
		})
	}
}

func TestGetPublishedPage(t *testing.T) {
	futureDate := time.Now().Add(24 * time.Hour)
	fakeStore := newPageTestStore()
	fakeStore.pagesByID[10] = newStoredPage(10, "Draft", "draft", nil)
	fakeStore.pagesByID[11] = newStoredPage(11, "Scheduled", "scheduled", &futureDate)
	app := &appLayer{store: fakeStore}

	tests := []struct {
		slug    string
		wantErr error
	}{
		{"", nil},
		{"about-us", nil},
		{"/about-us/", nil},
		{"draft", ErrPageNotFound},
		{"scheduled", ErrPageNotFound},
		{"missing", ErrPageNotFound},
	}

	for _, test := range tests {
		_, err := app.GetPublishedPage(test.slug)
		if !errors.Is(err, test.wantErr) {
			t.Errorf("GetPublishedPage(%q) error = %v, want %v", test.slug, err, test.wantErr)
		}
	}
}
