//
// Page App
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
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/store"
)

const (
	homepageSlug      = ""
	maxPageSlugLength = 255
	minBlockItemCount = 1
	maxBlockItemCount = 12
	emptyBlockOptions = "{}"
	jsonNull          = "null"

	pageThemePrimary = "primary"
	pageThemeLight   = "light"
	pageThemeDark    = "dark"

	pageLayoutOneColumn                      = "one_column"
	pageLayoutTwoColumnEven                  = "two_column_even"
	pageLayoutTwoColumnEvenWithHeader        = "two_column_even_with_header"
	pageLayoutTwoColumnNarrowLeft            = "two_column_narrow_left"
	pageLayoutTwoColumnNarrowLeftWithHeader  = "two_column_narrow_left_with_header"
	pageLayoutTwoColumnNarrowRight           = "two_column_narrow_right"
	pageLayoutTwoColumnNarrowRightWithHeader = "two_column_narrow_right_with_header"
	pageLayoutThreeColumn                    = "three_column"
	pageLayoutThreeColumnWithHeader          = "three_column_with_header"
	pageLayoutFourColumn                     = "four_column"
	pageLayoutFourColumnWithHeader           = "four_column_with_header"

	pageBottomDividerFlat = "flat"
	pageBottomDividerWave = "wave"

	pageBlockTypeRichText         = "rich_text"
	pageBlockTypeImage            = "image"
	pageBlockTypeForm             = "form"
	pageBlockTypeLatestPosts      = "latest_posts"
	pageBlockTypeUpcomingEvents   = "upcoming_events"
	pageBlockTypeNewsletterSignUp = "newsletter_sign_up"
	pageBlockTypeHeader           = "header"
	pageBlockTypeHero             = "hero"
)

var (
	ErrPageNotFound = errors.New("page not found")
	ErrInvalidPage  = errors.New("invalid page")

	pageSlugPattern          = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*(?:/[a-z0-9]+(?:-[a-z0-9]+)*)*$`)
	reservedPageSlugSegments = []string{"api", "assets", "b", "blog", "donate", "events", "form", "ics", "manage", "rss"}
	pageThemes               = []string{pageThemePrimary, pageThemeLight, pageThemeDark}
	pageBottomDividers       = []string{pageBottomDividerFlat, pageBottomDividerWave}
	pageLayoutColumnCounts   = map[string]int{
		pageLayoutOneColumn:                      1,
		pageLayoutTwoColumnEven:                  2,
		pageLayoutTwoColumnEvenWithHeader:        3,
		pageLayoutTwoColumnNarrowLeft:            2,
		pageLayoutTwoColumnNarrowLeftWithHeader:  3,
		pageLayoutTwoColumnNarrowRight:           2,
		pageLayoutTwoColumnNarrowRightWithHeader: 3,
		pageLayoutThreeColumn:                    3,
		pageLayoutThreeColumnWithHeader:          4,
		pageLayoutFourColumn:                     4,
		pageLayoutFourColumnWithHeader:           5,
	}
)

type richTextBlockOptions struct {
	Body string `json:"body"`
}

type imageBlockOptions struct {
	AltText string `json:"altText"`
}

type formBlockOptions struct{}

type itemCountBlockOptions struct {
	Count int `json:"count"`
}

type headerBlockOptions struct {
	AltText  string `json:"altText"`
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	Body     string `json:"body"`
}

type heroBlockOptions struct {
	Title string `json:"title"`
}

func (a *appLayer) CreatePage(user *models.UserInternal, page models.PageInternal) (*models.PageInternal, error) {
	page = normalizePage(page)
	if err := a.validatePage(0, page); err != nil {
		return &models.PageInternal{}, err
	}

	storedPage, err := a.store.CreatePage(user.Username, buildStorePage(page))
	if err != nil {
		return &models.PageInternal{}, err
	}

	return a.internalizePage(storedPage)
}

func (a *appLayer) UpdatePage(user *models.UserInternal, id uint, page models.PageInternal) (*models.PageInternal, error) {
	existingPage, err := a.store.GetPage(id)
	if err != nil {
		return &models.PageInternal{}, translatePageStoreError(err)
	}

	page = normalizePage(page)
	if existingPage.Slug == homepageSlug && page.Slug != homepageSlug {
		return &models.PageInternal{}, newInvalidPageError("the homepage slug cannot be changed")
	}

	if err := a.validatePage(id, page); err != nil {
		return &models.PageInternal{}, err
	}

	storedPage, err := a.store.UpdatePage(id, user.Username, buildStorePage(page))
	if err != nil {
		return &models.PageInternal{}, translatePageStoreError(err)
	}

	return a.internalizePage(storedPage)
}

func (a *appLayer) DeletePage(id uint) error {
	page, err := a.store.GetPage(id)
	if err != nil {
		return translatePageStoreError(err)
	}

	if page.Slug == homepageSlug {
		return newInvalidPageError("the homepage cannot be deleted")
	}

	return translatePageStoreError(a.store.DeletePage(id))
}

func (a *appLayer) GetAllPages() (*[]models.PageInternal, error) {
	pages, err := a.store.GetAllPages()
	if err != nil {
		return &[]models.PageInternal{}, err
	}

	pagesInternal := make([]models.PageInternal, len(*pages))
	for i := range *pages {
		pagesInternal[i].Internalize(&(*pages)[i])
	}

	return &pagesInternal, nil
}

func (a *appLayer) GetPage(id uint) (*models.PageInternal, error) {
	page, err := a.store.GetPage(id)
	if err != nil {
		return &models.PageInternal{}, translatePageStoreError(err)
	}

	return a.internalizePage(page)
}

func (a *appLayer) GetPublishedPage(slug string) (*models.PageInternal, error) {
	page, err := a.store.GetPageWithSlug(normalizePageSlug(slug))
	if err != nil {
		return &models.PageInternal{}, translatePageStoreError(err)
	}

	if !isPublished(page.PublishedAt) {
		return &models.PageInternal{}, ErrPageNotFound
	}

	return a.internalizePage(page)
}

func (a *appLayer) internalizePage(storedPage *store.Page) (*models.PageInternal, error) {
	page := &models.PageInternal{}
	page.Internalize(storedPage)

	ogImageURL, ogImageType, err := a.resolveAssetURLAndType(storedPage.OgImage)
	if err != nil {
		return &models.PageInternal{}, err
	}
	page.OgImageURL = ogImageURL
	page.OgImageType = ogImageType

	for sectionIndex, section := range storedPage.Sections {
		for blockIndex, block := range section.Blocks {
			if err := a.resolvePageBlockAssetURLs(&page.Sections[sectionIndex].Blocks[blockIndex], &block); err != nil {
				return &models.PageInternal{}, err
			}
		}
	}

	return page, nil
}

func (a *appLayer) resolvePageBlockAssetURLs(block *models.PageBlockInternal, storedBlock *store.PageBlock) error {
	assetURL, _, err := a.resolveAssetURLAndType(storedBlock.Asset)
	if err != nil {
		return err
	}
	block.AssetURL = assetURL

	highResAssetURL, _, err := a.resolveAssetURLAndType(storedBlock.HighResAsset)
	if err != nil {
		return err
	}
	block.HighResAssetURL = highResAssetURL

	return nil
}

func isPublished(publishedAt *time.Time) bool {
	return publishedAt != nil && !publishedAt.After(time.Now())
}

func translatePageStoreError(err error) error {
	if errors.Is(err, store.ErrPageNotFound) {
		return ErrPageNotFound
	}

	return err
}

func newInvalidPageError(reason string) error {
	return fmt.Errorf("%w: %s", ErrInvalidPage, reason)
}

func normalizePageSlug(slug string) string {
	return strings.Trim(strings.TrimSpace(slug), "/")
}

func normalizePage(page models.PageInternal) models.PageInternal {
	page.Name = collapseWhitespace(page.Name)
	page.Slug = normalizePageSlug(page.Slug)
	page.OgTitle = collapseWhitespace(page.OgTitle)
	page.OgDescription = strings.TrimSpace(page.OgDescription)
	page.OgImageAltText = strings.TrimSpace(page.OgImageAltText)

	sections := make([]models.PageSectionInternal, len(page.Sections))
	for i, section := range page.Sections {
		sections[i] = normalizePageSection(section)
	}
	page.Sections = sections

	return page
}

func normalizePageSection(section models.PageSectionInternal) models.PageSectionInternal {
	columnCount, isKnownLayout := pageLayoutColumnCounts[section.Layout]

	blocks := make([]models.PageBlockInternal, 0, len(section.Blocks))
	for _, block := range section.Blocks {
		if isKnownLayout && block.ColumnIndex >= columnCount {
			continue
		}
		blocks = append(blocks, normalizePageBlock(block))
	}

	slices.SortStableFunc(blocks, func(first, second models.PageBlockInternal) int {
		return first.ColumnIndex - second.ColumnIndex
	})
	section.Blocks = blocks

	return section
}

func normalizePageBlock(block models.PageBlockInternal) models.PageBlockInternal {
	if block.Type != pageBlockTypeImage && block.Type != pageBlockTypeHeader && block.Type != pageBlockTypeHero {
		block.AssetID = nil
		block.HighResAssetID = nil
	}

	if block.Type != pageBlockTypeForm {
		block.FormID = nil
	}

	trimmedOptions := string(bytes.TrimSpace(block.Options))
	if trimmedOptions == "" || trimmedOptions == jsonNull {
		block.Options = json.RawMessage(emptyBlockOptions)
	}

	return block
}

func (a *appLayer) validatePage(id uint, page models.PageInternal) error {
	if page.Name == "" {
		return newInvalidPageError("name is required")
	}

	if problem := findPageSlugProblem(page.Slug); problem != "" {
		return newInvalidPageError(problem)
	}

	if page.Slug == homepageSlug && !isPublished(page.PublishedAt) {
		return newInvalidPageError("the homepage must stay published")
	}

	slugInUseProblem, err := a.findSlugInUseProblem(id, page.Slug)
	if err != nil {
		return err
	}
	if slugInUseProblem != "" {
		return newInvalidPageError(slugInUseProblem)
	}

	ogImageProblem, err := a.findOgImageProblem(page.OgImageAssetID, page.OgImageAltText)
	if err != nil {
		return err
	}
	if ogImageProblem != "" {
		return newInvalidPageError(ogImageProblem)
	}

	for sectionIndex, section := range page.Sections {
		sectionProblem, err := a.findPageSectionProblem(section)
		if err != nil {
			return err
		}
		if sectionProblem != "" {
			return newInvalidPageError(fmt.Sprintf("section %d: %s", sectionIndex+1, sectionProblem))
		}
	}

	return nil
}

func findPageSlugProblem(slug string) string {
	if slug == homepageSlug {
		return ""
	}

	if len(slug) > maxPageSlugLength {
		return fmt.Sprintf("slug is longer than %d characters", maxPageSlugLength)
	}

	if !pageSlugPattern.MatchString(slug) {
		return "slug may only contain lowercase letters, numbers, and dashes, with segments separated by a slash"
	}

	firstSegment, _, _ := strings.Cut(slug, "/")
	if slices.Contains(reservedPageSlugSegments, firstSegment) {
		return fmt.Sprintf("slug cannot start with the reserved word %q", firstSegment)
	}

	return ""
}

func (a *appLayer) findSlugInUseProblem(id uint, slug string) (string, error) {
	existingPage, err := a.store.GetPageWithSlug(slug)
	if errors.Is(err, store.ErrPageNotFound) {
		return "", nil
	}
	if err != nil {
		return "", err
	}

	if existingPage.ID != id {
		return "slug is already in use by another page", nil
	}

	return "", nil
}

func (a *appLayer) findOgImageProblem(ogImageAssetID *uint, ogImageAltText string) (string, error) {
	if ogImageAssetID == nil {
		return "", nil
	}

	if ogImageAltText == "" {
		return "open graph image alt text is required", nil
	}

	return a.findMissingAssetProblem(*ogImageAssetID, "open graph image")
}

func (a *appLayer) findPageSectionProblem(section models.PageSectionInternal) (string, error) {
	if !slices.Contains(pageThemes, section.Theme) {
		return fmt.Sprintf("theme %q is not supported", section.Theme), nil
	}

	if _, isKnownLayout := pageLayoutColumnCounts[section.Layout]; !isKnownLayout {
		return fmt.Sprintf("layout %q is not supported", section.Layout), nil
	}

	if !slices.Contains(pageBottomDividers, section.BottomDivider) {
		return fmt.Sprintf("bottom divider %q is not supported", section.BottomDivider), nil
	}

	usedColumns := map[int]bool{}
	for _, block := range section.Blocks {
		if block.ColumnIndex < 0 {
			return "block column index cannot be negative", nil
		}

		if usedColumns[block.ColumnIndex] {
			return fmt.Sprintf("column %d has more than one block", block.ColumnIndex+1), nil
		}
		usedColumns[block.ColumnIndex] = true

		if block.Type == pageBlockTypeHero && section.Layout != pageLayoutOneColumn {
			return "hero block can only be used in a one column section", nil
		}

		if block.Type == pageBlockTypeHeader && section.Layout != pageLayoutOneColumn {
			return "header block can only be used in a one column section", nil
		}

		blockProblem, err := a.findPageBlockProblem(block)
		if err != nil {
			return "", err
		}
		if blockProblem != "" {
			return fmt.Sprintf("column %d: %s", block.ColumnIndex+1, blockProblem), nil
		}
	}

	return "", nil
}

func (a *appLayer) findPageBlockProblem(block models.PageBlockInternal) (string, error) {
	switch block.Type {
	case pageBlockTypeRichText:
		return findRichTextBlockProblem(block.Options), nil
	case pageBlockTypeImage:
		return a.findImageBlockProblem(block)
	case pageBlockTypeForm:
		return a.findFormBlockProblem(block)
	case pageBlockTypeLatestPosts, pageBlockTypeUpcomingEvents:
		return findItemCountBlockProblem(block.Options), nil
	case pageBlockTypeNewsletterSignUp:
		return "", nil
	case pageBlockTypeHeader:
		return a.findHeaderBlockProblem(block)
	case pageBlockTypeHero:
		return a.findHeroBlockProblem(block)
	default:
		return fmt.Sprintf("block type %q is not supported", block.Type), nil
	}
}

func findRichTextBlockProblem(rawOptions json.RawMessage) string {
	options := richTextBlockOptions{}
	if err := decodeBlockOptions(rawOptions, &options); err != nil {
		return "rich text block options are invalid"
	}

	if strings.TrimSpace(options.Body) == "" {
		return "rich text block requires a body"
	}

	return ""
}

func (a *appLayer) findImageBlockProblem(block models.PageBlockInternal) (string, error) {
	options := imageBlockOptions{}
	if err := decodeBlockOptions(block.Options, &options); err != nil {
		return "image block options are invalid", nil
	}

	if block.AssetID == nil {
		return "image block requires an image", nil
	}

	return a.findBlockImageProblem(block)
}

func (a *appLayer) findFormBlockProblem(block models.PageBlockInternal) (string, error) {
	options := formBlockOptions{}
	if err := decodeBlockOptions(block.Options, &options); err != nil {
		return "form block options are invalid", nil
	}

	if block.FormID == nil {
		return "form block requires a form", nil
	}

	formExists, err := a.store.FormExists(*block.FormID)
	if err != nil {
		return "", err
	}
	if !formExists {
		return "form does not exist", nil
	}

	return "", nil
}

func findItemCountBlockProblem(rawOptions json.RawMessage) string {
	options := itemCountBlockOptions{}
	if err := decodeBlockOptions(rawOptions, &options); err != nil {
		return "block options are invalid"
	}

	if options.Count < minBlockItemCount || options.Count > maxBlockItemCount {
		return fmt.Sprintf("count must be between %d and %d", minBlockItemCount, maxBlockItemCount)
	}

	return ""
}

func (a *appLayer) findHeaderBlockProblem(block models.PageBlockInternal) (string, error) {
	options := headerBlockOptions{}
	if err := decodeBlockOptions(block.Options, &options); err != nil {
		return "header block options are invalid", nil
	}

	if strings.TrimSpace(options.Title) == "" {
		return "header block requires a title", nil
	}

	if block.AssetID == nil {
		return "header block requires an image", nil
	}

	return a.findBlockImageProblem(block)
}

func (a *appLayer) findHeroBlockProblem(block models.PageBlockInternal) (string, error) {
	options := heroBlockOptions{}
	if err := decodeBlockOptions(block.Options, &options); err != nil {
		return "hero block options are invalid", nil
	}

	if strings.TrimSpace(options.Title) == "" {
		return "hero block requires a title", nil
	}

	if block.AssetID == nil {
		return "hero block requires an image", nil
	}

	return a.findBlockImageProblem(block)
}

// Expects the block to have an image; the high resolution image is optional.
func (a *appLayer) findBlockImageProblem(block models.PageBlockInternal) (string, error) {
	problem, err := a.findMissingAssetProblem(*block.AssetID, "image")
	if problem != "" || err != nil {
		return problem, err
	}

	if block.HighResAssetID == nil {
		return "", nil
	}

	return a.findMissingAssetProblem(*block.HighResAssetID, "high resolution image")
}

func decodeBlockOptions(rawOptions json.RawMessage, target any) error {
	decoder := json.NewDecoder(bytes.NewReader(rawOptions))
	decoder.DisallowUnknownFields()

	return decoder.Decode(target)
}

func buildStorePage(page models.PageInternal) store.Page {
	storePage := store.Page{
		Name:           page.Name,
		Slug:           page.Slug,
		PublishedAt:    page.PublishedAt,
		OgTitle:        page.OgTitle,
		OgDescription:  page.OgDescription,
		OgImageAssetID: page.OgImageAssetID,
		OgImageAltText: page.OgImageAltText,
		Sections:       make([]store.PageSection, len(page.Sections)),
	}

	for i, section := range page.Sections {
		storePage.Sections[i] = buildStorePageSection(section)
	}

	return storePage
}

func buildStorePageSection(section models.PageSectionInternal) store.PageSection {
	storeSection := store.PageSection{
		Theme:         section.Theme,
		Layout:        section.Layout,
		BottomDivider: section.BottomDivider,
		Blocks:        make([]store.PageBlock, len(section.Blocks)),
		Name:          section.Name,
	}

	for i, block := range section.Blocks {
		storeSection.Blocks[i] = store.PageBlock{
			ColumnIndex:    block.ColumnIndex,
			Type:           block.Type,
			AssetID:        block.AssetID,
			HighResAssetID: block.HighResAssetID,
			FormID:         block.FormID,
			Options:        string(block.Options),
		}
	}

	return storeSection
}
