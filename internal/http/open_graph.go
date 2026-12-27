//
// Open Graph Page Rendering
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

package http

import (
	"bytes"
	"errors"
	"html/template"
	"log/slog"
	"net/http"
	"os"
	"path"
	"regexp"
	"strings"

	"github.com/OutClimb/OutClimb/internal/app"
	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/gin-gonic/gin"
)

const (
	siteName        = "OutClimb"
	pageTitleSuffix = "OutClimb - Queer Climbing"

	openGraphHeadTemplatePath = "./web/templates/open_graph_head.html"
)

var existingTitlePattern = regexp.MustCompile(`[ \t]*<title>.*?</title>`)

type openGraphMetadata struct {
	SiteName     string
	PageTitle    string
	Title        string
	Description  string
	URL          string
	ImageURL     string
	ImageType    string
	ImageAltText string
}

func (h *httpLayer) loadOpenGraphHeadTemplate() {
	headTemplate, err := template.ParseFiles(openGraphHeadTemplatePath)
	if err != nil {
		slog.Error(
			"Unable to load open graph head template, pages will be served without open graph metadata",
			"layer", "http",
			"entity", "http",
			"path", openGraphHeadTemplatePath,
			"error", err,
		)
		return
	}

	h.openGraphHeadTemplate = headTemplate
}

func (h *httpLayer) serveEventsFrontend(c *gin.Context) {
	h.serveFrontendWithOpenGraph(c, eventsFrontendDirectory, isSingleSegmentSlug, app.ErrEventNotFound, h.fetchEventOpenGraphMetadata)
}

func (h *httpLayer) serveBlogFrontend(c *gin.Context) {
	h.serveFrontendWithOpenGraph(c, blogFrontendDirectory, isSingleSegmentSlug, app.ErrPostNotFound, h.fetchPostOpenGraphMetadata)
}

func (h *httpLayer) servePagesFrontend(c *gin.Context) {
	h.serveFrontendWithOpenGraph(c, pagesFrontendDirectory, isPossiblePageSlug, app.ErrPageNotFound, h.fetchPageOpenGraphMetadata)
}

func (h *httpLayer) serveFrontendWithOpenGraph(c *gin.Context, directory string, isContentSlug func(slug string) bool, notFoundError error, fetchMetadata func(slug string) (openGraphMetadata, error)) {
	cleanedPath := path.Clean("/" + c.Request.URL.Path)
	slug := strings.TrimPrefix(cleanedPath, "/")

	if h.openGraphHeadTemplate == nil || !isContentSlug(slug) || staticFileExists(directory, cleanedPath) {
		h.serveFrontend(c, directory)
		return
	}

	metadata, err := fetchMetadata(slug)
	if errors.Is(err, notFoundError) {
		h.serveIndexWithStatus(c, directory, http.StatusNotFound, nil)
		return
	}
	if err != nil {
		slog.Error(
			"Unable to fetch content for open graph metadata",
			"layer", "http",
			"entity", "http",
			"directory", directory,
			"slug", slug,
			"error", err,
		)
		h.serveFrontend(c, directory)
		return
	}

	h.serveIndexWithStatus(c, directory, http.StatusOK, &metadata)
}

func (h *httpLayer) fetchEventOpenGraphMetadata(slug string) (openGraphMetadata, error) {
	event, err := h.app.GetEvent(0, slug)
	if err != nil {
		return openGraphMetadata{}, err
	}

	return newOpenGraphMetadata(event.Title, event.Excerpt, h.config.EventsDomain, event.Slug, event.FeaturedImageURL, event.FeaturedImageType, event.FeaturedImageAltText), nil
}

func (h *httpLayer) fetchPostOpenGraphMetadata(slug string) (openGraphMetadata, error) {
	post, err := h.app.GetPublishedPost(0, slug)
	if err != nil {
		return openGraphMetadata{}, err
	}

	return newOpenGraphMetadata(post.Title, post.Excerpt, h.config.BlogDomain, post.Slug, post.FeaturedImageURL, post.FeaturedImageType, post.FeaturedImageAltText), nil
}

func (h *httpLayer) fetchPageOpenGraphMetadata(slug string) (openGraphMetadata, error) {
	page, err := h.app.GetPublishedPage(slug)
	if err != nil {
		return openGraphMetadata{}, err
	}

	return newPageOpenGraphMetadata(page, h.config.MainDomain), nil
}

func newPageOpenGraphMetadata(page *models.PageInternal, domain string) openGraphMetadata {
	title := page.OgTitle
	if title == "" {
		title = page.Name
	}

	return openGraphMetadata{
		SiteName:     siteName,
		PageTitle:    page.Name + " — " + pageTitleSuffix,
		Title:        title,
		Description:  page.OgDescription,
		URL:          "https://" + domain + "/" + page.Slug,
		ImageURL:     page.OgImageURL,
		ImageType:    page.OgImageType,
		ImageAltText: page.OgImageAltText,
	}
}

func newOpenGraphMetadata(title, description, domain, slug, imageURL, imageType, imageAltText string) openGraphMetadata {
	return openGraphMetadata{
		SiteName:     siteName,
		PageTitle:    title + " — " + pageTitleSuffix,
		Title:        title,
		Description:  description,
		URL:          "https://" + domain + "/" + slug,
		ImageURL:     imageURL,
		ImageType:    imageType,
		ImageAltText: imageAltText,
	}
}

func (h *httpLayer) serveIndexWithStatus(c *gin.Context, directory string, status int, metadata *openGraphMetadata) {
	indexData, err := os.ReadFile(directory + indexPath)
	if err != nil {
		slog.Error(
			"Unable to read index file",
			"layer", "http",
			"entity", "http",
			"directory", directory,
			"error", err,
		)
		c.Status(http.StatusInternalServerError)
		return
	}

	if metadata != nil {
		indexData, err = injectOpenGraphMetadata(indexData, h.openGraphHeadTemplate, *metadata)
		if err != nil {
			slog.Error(
				"Unable to render open graph metadata",
				"layer", "http",
				"entity", "http",
				"error", err,
			)
			c.Status(http.StatusInternalServerError)
			return
		}
	}

	h.servePage(c, status, h.addNavigation(indexData))
}

func injectOpenGraphMetadata(indexHTML []byte, headTemplate *template.Template, metadata openGraphMetadata) ([]byte, error) {
	var renderedHead bytes.Buffer
	if err := headTemplate.Execute(&renderedHead, metadata); err != nil {
		return nil, err
	}

	if loc := existingTitlePattern.FindIndex(indexHTML); loc != nil {
		return bytes.Replace(indexHTML, indexHTML[loc[0]:loc[1]], renderedHead.Bytes(), 1), nil
	}

	slog.Warn(
		"No title tag found in index HTML file",
		"layer", "http",
		"entity", "http",
	)

	return indexHTML, nil
}

func isSingleSegmentSlug(slug string) bool {
	return slug != "" && !strings.Contains(slug, "/")
}

func isPossiblePageSlug(slug string) bool {
	return !strings.Contains(slug, ".")
}

func staticFileExists(directory string, cleanedPath string) bool {
	file, _ := openRegularFile(http.Dir(directory), cleanedPath)
	if file == nil {
		return false
	}

	_ = file.Close()
	return true
}
