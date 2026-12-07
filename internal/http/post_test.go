//
// Post Route Tests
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
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/OutClimb/OutClimb/internal/app"
	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/http/middleware"
	"github.com/OutClimb/OutClimb/internal/utils"
	"github.com/golang-jwt/jwt/v5"
)

const (
	postTestRateLimit      = 2
	postTestPublishedID    = 7
	postTestDraftID        = 8
	postTestBlogDomain     = "blog.example.test"
	postTestUnknownDomain  = "unknown.example.test"
	postPermissionRead     = 1
	postPermissionWrite    = 2
	postTestCreateBodyJSON = `{"title":"Trip Report","slug":"trip-report","publishedAt":"2026-12-01T12:00:00Z","featuredImageAssetId":3,"featuredImageAltText":"Crag","excerpt":"We went","body":"Great","tags":["Outdoor"],"links":[{"label":"Photos","url":"https://photos.example.test"}]}`
)

type fakePostApp struct {
	app.AppLayer
	includedDraftsAndScheduled bool
	createdTitle               string
	createdPublishedAt         *time.Time
	createdTags                []string
	createdLinks               []models.PostLinkInternal
}

func (f *fakePostApp) GetUser(userID uint) (*models.UserInternal, error) {
	return &models.UserInternal{ID: userID, Username: "admin"}, nil
}

func (f *fakePostApp) GetPost(id uint) (*models.PostInternal, error) {
	if id != postTestPublishedID && id != postTestDraftID {
		return &models.PostInternal{}, app.ErrPostNotFound
	}

	return newTestPostInternal(id), nil
}

func (f *fakePostApp) GetPublishedPost(id uint) (*models.PostInternal, error) {
	if id != postTestPublishedID {
		return &models.PostInternal{}, app.ErrPostNotFound
	}

	return newTestPostInternal(id), nil
}

func (f *fakePostApp) GetAllPosts(includeDraftsAndScheduled bool) (*[]models.PostInternal, error) {
	f.includedDraftsAndScheduled = includeDraftsAndScheduled
	return &[]models.PostInternal{*newTestPostInternal(postTestPublishedID)}, nil
}

func (f *fakePostApp) GetPostFeed() (*models.PostFeedInternal, error) {
	return &models.PostFeedInternal{Title: "OutClimb Blog Posts", Posts: []*models.PostInternal{newTestPostInternal(postTestPublishedID)}}, nil
}

func (f *fakePostApp) GetEventFeed(startDate, endDate *time.Time, includePast bool) (*models.EventFeedInternal, error) {
	return &models.EventFeedInternal{Title: "OutClimb Events"}, nil
}

func (f *fakePostApp) CreatePost(user *models.UserInternal, title, slug string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.PostLinkInternal) (*models.PostInternal, error) {
	f.createdTitle = title
	f.createdPublishedAt = publishedAt
	f.createdTags = tags
	f.createdLinks = links
	return newTestPostInternal(postTestPublishedID), nil
}

func (f *fakePostApp) DeletePost(id uint) error {
	return nil
}

func (f *fakePostApp) GetAllTags() ([]string, error) {
	return []string{"Outdoor"}, nil
}

func newTestPostInternal(id uint) *models.PostInternal {
	publishedAt := time.Date(2026, time.December, 1, 12, 0, 0, 0, time.UTC)

	return &models.PostInternal{
		ID:          id,
		Title:       "Trip Report",
		Slug:        "trip-report",
		PublishedAt: &publishedAt,
		Excerpt:     "We went",
		Body:        "Great",
	}
}

func newPostTestEngine(fake *fakePostApp) http.Handler {
	config := &utils.HttpConfig{
		DefaultRedirectURL:   eventTestDefaultURL,
		BlogDomain:           postTestBlogDomain,
		EventsDomain:         eventTestEventsDomain,
		EventRateLimit:       postTestRateLimit,
		EventRateLimitWindow: eventTestRateLimitSpan,
		PostRateLimit:        postTestRateLimit,
		PostRateLimitWindow:  eventTestRateLimitSpan,
		MaxJsonBodySize:      eventTestMaxBodySize,
		Jwt:                  utils.JwtConfig{Secret: eventTestJwtSecret, Issuer: eventTestJwtIssuer},
	}

	return New(fake, config, "test").engine
}

func signPostToken(t *testing.T, postPermission uint) string {
	t.Helper()

	claims := middleware.JwtClaims{
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    eventTestJwtIssuer + "-" + middleware.JwtVersion,
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
		},
		User: middleware.JwtUserClaim{
			ID:          eventTestAdminUserID,
			Role:        "Editor",
			Permissions: map[string]uint{"post": postPermission},
		},
	}

	signed, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(eventTestJwtSecret))
	if err != nil {
		t.Fatalf("signing token: %v", err)
	}

	return signed
}

func performPostRequest(handler http.Handler, method, host, target, token, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, target, strings.NewReader(body))
	request.RemoteAddr = eventTestRemoteAddress
	request.Host = host
	if token != "" {
		request.Header.Set("Authorization", "Bearer "+token)
	}

	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)

	return recorder
}

func TestAdminPostRoutesRejectRequestsWithoutValidToken(t *testing.T) {
	handler := newPostTestEngine(&fakePostApp{})

	routes := []struct{ method, target string }{
		{http.MethodGet, "/api/v1/post"},
		{http.MethodGet, "/api/v1/post/tags"},
		{http.MethodGet, "/api/v1/post/7"},
		{http.MethodPost, "/api/v1/post"},
		{http.MethodPut, "/api/v1/post/7"},
		{http.MethodDelete, "/api/v1/post/7"},
	}
	for _, route := range routes {
		withoutHeader := performPostRequest(handler, route.method, postTestBlogDomain, route.target, "", "")
		if withoutHeader.Code != http.StatusBadRequest {
			t.Errorf("%s %s without header = %d, want %d", route.method, route.target, withoutHeader.Code, http.StatusBadRequest)
		}

		withInvalidToken := performPostRequest(handler, route.method, postTestBlogDomain, route.target, "not-a-jwt", "")
		if withInvalidToken.Code != http.StatusUnauthorized {
			t.Errorf("%s %s with invalid token = %d, want %d", route.method, route.target, withInvalidToken.Code, http.StatusUnauthorized)
		}
	}
}

func TestAdminPostRoutesEnforcePostPermission(t *testing.T) {
	tests := []struct {
		name       string
		permission uint
		method     string
		target     string
		wantStatus int
	}{
		{"no permission cannot list", 0, http.MethodGet, "/api/v1/post", http.StatusUnauthorized},
		{"read permission can list", postPermissionRead, http.MethodGet, "/api/v1/post", http.StatusOK},
		{"read permission can get a draft", postPermissionRead, http.MethodGet, "/api/v1/post/8", http.StatusOK},
		{"read permission can list tags", postPermissionRead, http.MethodGet, "/api/v1/post/tags", http.StatusOK},
		{"read permission cannot delete", postPermissionRead, http.MethodDelete, "/api/v1/post/7", http.StatusUnauthorized},
		{"write permission can delete", postPermissionWrite, http.MethodDelete, "/api/v1/post/7", http.StatusOK},
		{"missing post is not found", postPermissionRead, http.MethodGet, "/api/v1/post/99", http.StatusNotFound},
		{"non-numeric id is rejected", postPermissionRead, http.MethodGet, "/api/v1/post/abc", http.StatusBadRequest},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			handler := newPostTestEngine(&fakePostApp{})
			token := signPostToken(t, test.permission)

			recorder := performPostRequest(handler, test.method, postTestBlogDomain, test.target, token, "")

			if recorder.Code != test.wantStatus {
				t.Errorf("status = %d, want %d: %s", recorder.Code, test.wantStatus, recorder.Body.String())
			}
		})
	}
}

func TestAdminPostListIncludesDraftsAndScheduled(t *testing.T) {
	fake := &fakePostApp{}
	handler := newPostTestEngine(fake)

	recorder := performPostRequest(handler, http.MethodGet, postTestBlogDomain, "/api/v1/post", signPostToken(t, postPermissionRead), "")

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}
	if !fake.includedDraftsAndScheduled {
		t.Error("admin list did not include drafts and scheduled posts")
	}
}

func TestCreatePostParsesCamelCaseBodyAndReturnsPost(t *testing.T) {
	fake := &fakePostApp{}
	handler := newPostTestEngine(fake)

	recorder := performPostRequest(handler, http.MethodPost, postTestBlogDomain, "/api/v1/post", signPostToken(t, postPermissionWrite), postTestCreateBodyJSON)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}
	if fake.createdTitle != "Trip Report" {
		t.Errorf("app received title %q, want %q", fake.createdTitle, "Trip Report")
	}
	if fake.createdPublishedAt == nil || !fake.createdPublishedAt.Equal(time.Date(2026, time.December, 1, 12, 0, 0, 0, time.UTC)) {
		t.Errorf("app received publishedAt %v, want 2026-12-01T12:00:00Z", fake.createdPublishedAt)
	}
	if !slices.Equal(fake.createdTags, []string{"Outdoor"}) {
		t.Errorf("app received tags %q, want [Outdoor]", fake.createdTags)
	}
	wantLinks := []models.PostLinkInternal{{Label: "Photos", URL: "https://photos.example.test"}}
	if !slices.Equal(fake.createdLinks, wantLinks) {
		t.Errorf("app received links %+v, want %+v", fake.createdLinks, wantLinks)
	}
	if !strings.Contains(recorder.Body.String(), `"publishedAt":"2026-12-01T12:00:00Z"`) {
		t.Errorf("response missing publishedAt in %s", recorder.Body.String())
	}
}

func TestCreatePostRejectsMalformedBody(t *testing.T) {
	handler := newPostTestEngine(&fakePostApp{})

	recorder := performPostRequest(handler, http.MethodPost, postTestBlogDomain, "/api/v1/post", signPostToken(t, postPermissionWrite), `{"publishedAt":"not a date"}`)

	if recorder.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400", recorder.Code)
	}
}

func TestPublicPostRoutesOnlyServePublishedPosts(t *testing.T) {
	fake := &fakePostApp{}
	handler := newPostTestEngine(fake)

	list := performPostRequest(handler, http.MethodGet, postTestBlogDomain, "/api/v1/posts", "", "")
	published := performPostRequest(handler, http.MethodGet, postTestBlogDomain, "/api/v1/posts/7", "", "")
	draft := performPostRequest(handler, http.MethodGet, postTestBlogDomain, "/api/v1/posts/8", "", "")

	if list.Code != http.StatusOK || published.Code != http.StatusOK {
		t.Errorf("list = %d, published = %d, want both 200", list.Code, published.Code)
	}
	if fake.includedDraftsAndScheduled {
		t.Error("public list included drafts and scheduled posts")
	}
	if draft.Code != http.StatusNotFound {
		t.Errorf("draft = %d, want 404", draft.Code)
	}
}

func TestPublicPostRoutesAreRateLimited(t *testing.T) {
	handler := newPostTestEngine(&fakePostApp{})

	var lastStatus int
	for range postTestRateLimit + 1 {
		lastStatus = performPostRequest(handler, http.MethodGet, postTestBlogDomain, "/api/v1/posts", "", "").Code
	}

	if lastStatus != http.StatusTooManyRequests {
		t.Errorf("status after exceeding limit = %d, want 429", lastStatus)
	}
}

func TestRSSServesFeedMatchingHost(t *testing.T) {
	tests := []struct {
		name      string
		host      string
		wantTitle string
	}{
		{"blog domain", postTestBlogDomain, "<title>OutClimb Blog Posts</title>"},
		{"events domain", eventTestEventsDomain, "<title>OutClimb Events</title>"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			handler := newPostTestEngine(&fakePostApp{})

			recorder := performPostRequest(handler, http.MethodGet, test.host, "/rss", "", "")

			if recorder.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
			}
			if !strings.Contains(recorder.Body.String(), test.wantTitle) {
				t.Errorf("body missing %s: %s", test.wantTitle, recorder.Body.String())
			}
		})
	}
}

func TestRSSOnUnknownHostIsNotFound(t *testing.T) {
	handler := newPostTestEngine(&fakePostApp{})

	recorder := performPostRequest(handler, http.MethodGet, postTestUnknownDomain, "/rss", "", "")

	if recorder.Code != http.StatusNotFound {
		t.Errorf("status = %d, want 404", recorder.Code)
	}
}

func TestBlogRSSHasItsOwnRateLimit(t *testing.T) {
	handler := newPostTestEngine(&fakePostApp{})

	for range postTestRateLimit {
		performPostRequest(handler, http.MethodGet, eventTestEventsDomain, "/rss", "", "")
	}
	blogStatus := performPostRequest(handler, http.MethodGet, postTestBlogDomain, "/rss", "", "").Code

	var lastBlogStatus int
	for range postTestRateLimit {
		lastBlogStatus = performPostRequest(handler, http.MethodGet, postTestBlogDomain, "/rss", "", "").Code
	}

	if blogStatus != http.StatusOK {
		t.Errorf("blog feed after exhausting events limit = %d, want 200", blogStatus)
	}
	if lastBlogStatus != http.StatusTooManyRequests {
		t.Errorf("blog feed after exceeding its limit = %d, want 429", lastBlogStatus)
	}
}
