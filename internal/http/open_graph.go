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
	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/gin-gonic/gin"
)

const (
	siteName        = "OutClimb"
	pageTitleSuffix = "OutClimb - Queer Climbing"

	openGraphHeadTemplatePath = "./web/templates/open_graph_head.html"
	pageDataScriptOpenTag     = `<script id="page-data" type="application/json">`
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

type frontendContent struct {
	metadata openGraphMetadata
	pageData *responses.PageResponsePublic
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
	h.serveFrontendWithOpenGraph(c, eventsFrontendDirectory, isSingleSegmentSlug, app.ErrEventNotFound, h.fetchEventContent)
}

func (h *httpLayer) serveBlogFrontend(c *gin.Context) {
	h.serveFrontendWithOpenGraph(c, blogFrontendDirectory, isSingleSegmentSlug, app.ErrPostNotFound, h.fetchPostContent)
}

func (h *httpLayer) servePagesFrontend(c *gin.Context) {
	h.serveFrontendWithOpenGraph(c, pagesFrontendDirectory, isPossiblePageSlug, app.ErrPageNotFound, h.fetchPageContent)
}

func (h *httpLayer) serveFrontendWithOpenGraph(c *gin.Context, directory string, isContentSlug func(slug string) bool, notFoundError error, fetchContent func(slug string) (frontendContent, error)) {
	cleanedPath := path.Clean("/" + c.Request.URL.Path)
	slug := strings.TrimPrefix(cleanedPath, "/")

	if h.openGraphHeadTemplate == nil || !isContentSlug(slug) || staticFileExists(directory, cleanedPath) {
		h.serveFrontend(c, directory)
		return
	}

	content, err := fetchContent(slug)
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

	h.serveIndexWithStatus(c, directory, http.StatusOK, &content)
}

func (h *httpLayer) fetchEventContent(slug string) (frontendContent, error) {
	event, err := h.app.GetEvent(0, slug)
	if err != nil {
		return frontendContent{}, err
	}

	return frontendContent{metadata: newOpenGraphMetadata(event.Title, event.Excerpt, h.config.EventsDomain, event.Slug, event.FeaturedImageURL, event.FeaturedImageType, event.FeaturedImageAltText)}, nil
}

func (h *httpLayer) fetchPostContent(slug string) (frontendContent, error) {
	post, err := h.app.GetPublishedPost(0, slug)
	if err != nil {
		return frontendContent{}, err
	}

	return frontendContent{metadata: newOpenGraphMetadata(post.Title, post.Excerpt, h.config.BlogDomain, post.Slug, post.FeaturedImageURL, post.FeaturedImageType, post.FeaturedImageAltText)}, nil
}

func (h *httpLayer) fetchPageContent(slug string) (frontendContent, error) {
	page, err := h.app.GetPublishedPage(slug)
	if err != nil {
		return frontendContent{}, err
	}

	pageData := &responses.PageResponsePublic{}
	pageData.Publicize(page)

	return frontendContent{metadata: newPageOpenGraphMetadata(page, h.config.MainDomain), pageData: pageData}, nil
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

func (h *httpLayer) serveIndexWithStatus(c *gin.Context, directory string, status int, content *frontendContent) {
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

	if content != nil {
		indexData, err = injectOpenGraphMetadata(indexData, h.openGraphHeadTemplate, content.metadata)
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

	if content != nil && content.pageData != nil {
		indexData = addPageData(indexData, content.pageData)
	}

	h.servePage(c, status, h.addNavigation(indexData))
}

func addPageData(indexHTML []byte, pageData *responses.PageResponsePublic) []byte {
	injectedHTML, err := injectJSONScript(indexHTML, pageDataScriptOpenTag, pageData)
	if err != nil {
		slog.Error(
			"Unable to render page data, the frontend will request it instead",
			"layer", "http",
			"entity", "http",
			"error", err,
		)
		return indexHTML
	}

	return injectedHTML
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
