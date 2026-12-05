//
// Events Route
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
	"path/filepath"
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
	eventTestJwtSecret      = "test-secret"
	eventTestJwtIssuer      = "test-issuer"
	eventTestRateLimit      = 2
	eventTestMaxBodySize    = 1 << 20
	eventTestRateLimitSpan  = "1m"
	eventTestExistingID     = 7
	eventTestAdminUserID    = 1
	eventPermissionRead     = 1
	eventPermissionWrite    = 2
	eventTestRemoteAddress  = "192.0.2.10:4321"
	eventTestEventsDomain   = "events.example.test"
	eventTestDefaultURL     = "https://default.example.test"
	eventTestExistingSlug   = "event-12-01-2026"
	eventTestCreateBodyJSON = `{"title":"Night Climb","startsAt":"2026-12-01T18:00:00-06:00","endsAt":"2026-12-01T20:00:00-06:00","locationName":"Gym","address":"1 Main St","city":"Austin","state":"TX","zip":"78701","featuredImageAssetId":3,"excerpt":"Climb","body":"Hello","tags":["Bouldering","Free"],"links":[{"label":"Register","url":"https://forms.example.test/register"}]}`
)

type fakeEventApp struct {
	app.AppLayer
	createdTitle string
	createdTags  []string
	createdLinks []models.EventLinkInternal

	feedStartDate   *time.Time
	feedEndDate     *time.Time
	feedIncludePast bool
	feedErr         error
}

func (f *fakeEventApp) GetEventFeed(startDate, endDate *time.Time, includePast bool) (*models.EventFeedInternal, error) {
	f.feedStartDate = startDate
	f.feedEndDate = endDate
	f.feedIncludePast = includePast
	if f.feedErr != nil {
		return nil, f.feedErr
	}

	return &models.EventFeedInternal{}, nil
}

func (f *fakeEventApp) GetUser(userID uint) (*models.UserInternal, error) {
	return &models.UserInternal{ID: userID, Username: "admin"}, nil
}

func (f *fakeEventApp) GetEvent(id uint) (*models.EventInternal, error) {
	if id != eventTestExistingID {
		return &models.EventInternal{}, app.ErrEventNotFound
	}

	return newTestEventInternal(id), nil
}

func (f *fakeEventApp) EventExistsWithSlug(slug string) (bool, error) {
	return slug == eventTestExistingSlug, nil
}

func (f *fakeEventApp) GetAllEvents() (*[]models.EventInternal, error) {
	return &[]models.EventInternal{*newTestEventInternal(eventTestExistingID)}, nil
}

func (f *fakeEventApp) CreateEvent(user *models.UserInternal, title, slug string, startsAt, endsAt time.Time, locationID *uint, locationName, address, city, state, zip string, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.EventLinkInternal) (*models.EventInternal, error) {
	f.createdTitle = title
	f.createdTags = tags
	f.createdLinks = links
	return newTestEventInternal(eventTestExistingID), nil
}

func (f *fakeEventApp) GetAllTags() ([]string, error) {
	return []string{"Bouldering", "Free"}, nil
}

func (f *fakeEventApp) DeleteEvent(id uint) error {
	return nil
}

func newTestEventInternal(id uint) *models.EventInternal {
	featuredImageAssetID := uint(3)

	return &models.EventInternal{
		ID:                   id,
		Title:                "Night Climb",
		StartsAt:             time.Date(2026, time.December, 2, 0, 0, 0, 0, time.UTC),
		EndsAt:               time.Date(2026, time.December, 2, 2, 0, 0, 0, time.UTC),
		LocationName:         "Gym",
		FeaturedImageAssetID: &featuredImageAssetID,
		FeaturedImageURL:     "https://assets.example.test/poster",
		Excerpt:              "Climb",
		Body:                 "Hello",
	}
}

func newEventTestEngine(fake *fakeEventApp) http.Handler {
	config := &utils.HttpConfig{
		DefaultRedirectURL:   eventTestDefaultURL,
		EventsDomain:         eventTestEventsDomain,
		EventRateLimit:       eventTestRateLimit,
		EventRateLimitWindow: eventTestRateLimitSpan,
		MaxJsonBodySize:      eventTestMaxBodySize,
		Jwt:                  utils.JwtConfig{Secret: eventTestJwtSecret, Issuer: eventTestJwtIssuer},
	}

	return New(fake, config, "test").engine
}

func signEventToken(t *testing.T, role string, eventPermission uint) string {
	t.Helper()

	claims := middleware.JwtClaims{
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    eventTestJwtIssuer + "-" + middleware.JwtVersion,
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
		},
		User: middleware.JwtUserClaim{
			ID:          eventTestAdminUserID,
			Role:        role,
			Permissions: map[string]uint{"event": eventPermission},
		},
	}

	signed, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(eventTestJwtSecret))
	if err != nil {
		t.Fatalf("signing token: %v", err)
	}

	return signed
}

func performEventRequest(handler http.Handler, method, target, token, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, target, strings.NewReader(body))
	request.RemoteAddr = eventTestRemoteAddress
	request.Host = eventTestEventsDomain
	if token != "" {
		request.Header.Set("Authorization", "Bearer "+token)
	}

	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)

	return recorder
}

func TestAdminEventRoutesRejectRequestsWithoutValidToken(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})

	routes := []struct{ method, target string }{
		{http.MethodGet, "/api/v1/event"},
		{http.MethodGet, "/api/v1/event/7"},
		{http.MethodPost, "/api/v1/event"},
		{http.MethodPut, "/api/v1/event/7"},
		{http.MethodDelete, "/api/v1/event/7"},
	}
	for _, route := range routes {
		withoutHeader := performEventRequest(handler, route.method, route.target, "", "")
		if withoutHeader.Code != http.StatusBadRequest {
			t.Errorf("%s %s without header = %d, want %d", route.method, route.target, withoutHeader.Code, http.StatusBadRequest)
		}

		withInvalidToken := performEventRequest(handler, route.method, route.target, "not-a-jwt", "")
		if withInvalidToken.Code != http.StatusUnauthorized {
			t.Errorf("%s %s with invalid token = %d, want %d", route.method, route.target, withInvalidToken.Code, http.StatusUnauthorized)
		}
	}
}

func TestAdminEventRoutesEnforceEventPermission(t *testing.T) {
	tests := []struct {
		name       string
		permission uint
		method     string
		target     string
		wantStatus int
	}{
		{"no permission cannot list", 0, http.MethodGet, "/api/v1/event", http.StatusUnauthorized},
		{"read permission can list", eventPermissionRead, http.MethodGet, "/api/v1/event", http.StatusOK},
		{"read permission can get one", eventPermissionRead, http.MethodGet, "/api/v1/event/7", http.StatusOK},
		{"read permission cannot delete", eventPermissionRead, http.MethodDelete, "/api/v1/event/7", http.StatusUnauthorized},
		{"write permission can delete", eventPermissionWrite, http.MethodDelete, "/api/v1/event/7", http.StatusOK},
		{"missing event is not found", eventPermissionRead, http.MethodGet, "/api/v1/event/99", http.StatusNotFound},
		{"non-numeric id is rejected", eventPermissionRead, http.MethodGet, "/api/v1/event/abc", http.StatusBadRequest},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			handler := newEventTestEngine(&fakeEventApp{})
			token := signEventToken(t, "Editor", test.permission)

			recorder := performEventRequest(handler, test.method, test.target, token, "")

			if recorder.Code != test.wantStatus {
				t.Errorf("status = %d, want %d: %s", recorder.Code, test.wantStatus, recorder.Body.String())
			}
		})
	}
}

func TestCreateEventParsesCamelCaseBodyAndReturnsEvent(t *testing.T) {
	fake := &fakeEventApp{}
	handler := newEventTestEngine(fake)
	token := signEventToken(t, "Editor", eventPermissionWrite)

	recorder := performEventRequest(handler, http.MethodPost, "/api/v1/event", token, eventTestCreateBodyJSON)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}
	if fake.createdTitle != "Night Climb" {
		t.Errorf("app received title %q, want %q", fake.createdTitle, "Night Climb")
	}
	if !slices.Equal(fake.createdTags, []string{"Bouldering", "Free"}) {
		t.Errorf("app received tags %q, want [Bouldering Free]", fake.createdTags)
	}
	wantLinks := []models.EventLinkInternal{{Label: "Register", URL: "https://forms.example.test/register"}}
	if !slices.Equal(fake.createdLinks, wantLinks) {
		t.Errorf("app received links %+v, want %+v", fake.createdLinks, wantLinks)
	}
	for _, fragment := range []string{`"startsAt":"2026-12-02T00:00:00Z"`, `"featuredImage":{"assetId":3,"url":"https://assets.example.test/poster"`, `"locationName":"Gym"`} {
		if !strings.Contains(recorder.Body.String(), fragment) {
			t.Errorf("response missing %s in %s", fragment, recorder.Body.String())
		}
	}
}

func TestCreateEventRejectsMalformedBody(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})
	token := signEventToken(t, "Editor", eventPermissionWrite)

	recorder := performEventRequest(handler, http.MethodPost, "/api/v1/event", token, `{"startsAt":"not a date"}`)

	if recorder.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400", recorder.Code)
	}
}

func TestPublicEventRoutesNeedNoToken(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})

	list := performEventRequest(handler, http.MethodGet, "/api/v1/events", "", "")
	one := performEventRequest(handler, http.MethodGet, "/api/v1/events/7", "", "")
	missing := performEventRequest(handler, http.MethodGet, "/api/v1/events/99", "", "")

	if list.Code != http.StatusOK || one.Code != http.StatusOK {
		t.Errorf("list = %d, one = %d, want both 200", list.Code, one.Code)
	}
	if missing.Code != http.StatusNotFound {
		t.Errorf("missing = %d, want 404", missing.Code)
	}
}

func TestPublicEventRoutesAreRateLimited(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})

	var lastStatus int
	for range eventTestRateLimit + 1 {
		lastStatus = performEventRequest(handler, http.MethodGet, "/api/v1/events", "", "").Code
	}

	if lastStatus != http.StatusTooManyRequests {
		t.Errorf("status after exceeding limit = %d, want 429", lastStatus)
	}
}

func TestEventsFeedIsRateLimited(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})

	var lastStatus int
	for range eventTestRateLimit + 1 {
		lastStatus = performEventRequest(handler, http.MethodGet, "/rss?startDate=not-a-date", "", "").Code
	}

	if lastStatus != http.StatusTooManyRequests {
		t.Errorf("status after exceeding limit = %d, want 429", lastStatus)
	}
}

func TestEventFeedRejectsMalformedDates(t *testing.T) {
	tests := []struct {
		name   string
		target string
	}{
		{"bad start date", "/rss?startDate=2026-12"},
		{"bad end date", "/rss?endDate=12/01/2026"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			handler := newEventTestEngine(&fakeEventApp{})

			recorder := performEventRequest(handler, http.MethodGet, test.target, "", "")

			if recorder.Code != http.StatusBadRequest {
				t.Errorf("status = %d, want %d", recorder.Code, http.StatusBadRequest)
			}
		})
	}
}

func TestEventFeedPassesDatesToApp(t *testing.T) {
	fake := &fakeEventApp{}
	handler := newEventTestEngine(fake)

	recorder := performEventRequest(handler, http.MethodGet, "/rss?startDate=2026-12-01&endDate=2027-01-01", "", "")

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}
	if fake.feedStartDate == nil || fake.feedStartDate.Format(time.DateOnly) != "2026-12-01" {
		t.Errorf("start date = %v, want 2026-12-01", fake.feedStartDate)
	}
	if fake.feedEndDate == nil || fake.feedEndDate.Format(time.DateOnly) != "2027-01-01" {
		t.Errorf("end date = %v, want 2027-01-01", fake.feedEndDate)
	}
}

func TestEventFeedWithoutDatesPassesNoDates(t *testing.T) {
	fake := &fakeEventApp{}
	handler := newEventTestEngine(fake)

	recorder := performEventRequest(handler, http.MethodGet, "/rss", "", "")

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}
	if fake.feedStartDate != nil || fake.feedEndDate != nil {
		t.Errorf("dates = %v, %v, want none", fake.feedStartDate, fake.feedEndDate)
	}
}

func TestEventFeedRejectsInvalidDateRange(t *testing.T) {
	fake := &fakeEventApp{feedErr: app.ErrInvalidDateRange}
	handler := newEventTestEngine(fake)

	recorder := performEventRequest(handler, http.MethodGet, "/rss?startDate=2026-12-02&endDate=2026-12-01", "", "")

	if recorder.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want %d", recorder.Code, http.StatusBadRequest)
	}
}

func TestEventCalendarIsRateLimited(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})

	var lastStatus int
	for range eventTestRateLimit + 1 {
		lastStatus = performEventRequest(handler, http.MethodGet, "/ics?startDate=not-a-date", "", "").Code
	}

	if lastStatus != http.StatusTooManyRequests {
		t.Errorf("status after exceeding limit = %d, want 429", lastStatus)
	}
}

func TestEventCalendarRejectsMalformedDates(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})

	recorder := performEventRequest(handler, http.MethodGet, "/ics?endDate=2026-13-01", "", "")

	if recorder.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want %d", recorder.Code, http.StatusBadRequest)
	}
}

func TestEventCalendarPassesDatesAndReturnsCalendar(t *testing.T) {
	fake := &fakeEventApp{}
	handler := newEventTestEngine(fake)

	recorder := performEventRequest(handler, http.MethodGet, "/ics?startDate=2026-12-01&endDate=2027-01-01", "", "")

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}
	if contentType := recorder.Header().Get("Content-Type"); contentType != "text/calendar; charset=utf-8" {
		t.Errorf("content type = %q, want text/calendar", contentType)
	}
	if !strings.HasPrefix(recorder.Body.String(), "BEGIN:VCALENDAR\r\n") {
		t.Errorf("body does not start a calendar: %q", recorder.Body.String())
	}
	if fake.feedStartDate == nil || fake.feedStartDate.Format(time.DateOnly) != "2026-12-01" {
		t.Errorf("start date = %v, want 2026-12-01", fake.feedStartDate)
	}
	if fake.feedEndDate == nil || fake.feedEndDate.Format(time.DateOnly) != "2027-01-01" {
		t.Errorf("end date = %v, want 2027-01-01", fake.feedEndDate)
	}
}

func TestEventFeedsPassIncludePastToApp(t *testing.T) {
	tests := []struct {
		target          string
		wantIncludePast bool
	}{
		{"/rss", false},
		{"/rss?includePast=true", true},
		{"/rss?includePast=false", false},
		{"/ics", false},
		{"/ics?includePast=true", true},
		{"/ics?includePast=false", false},
	}

	for _, test := range tests {
		t.Run(test.target, func(t *testing.T) {
			fake := &fakeEventApp{}
			handler := newEventTestEngine(fake)

			recorder := performEventRequest(handler, http.MethodGet, test.target, "", "")

			if recorder.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
			}
			if fake.feedIncludePast != test.wantIncludePast {
				t.Errorf("includePast = %v, want %v", fake.feedIncludePast, test.wantIncludePast)
			}
		})
	}
}

func TestEventFeedsRejectMalformedIncludePast(t *testing.T) {
	for _, target := range []string{"/rss?includePast=yes", "/ics?includePast=yes"} {
		t.Run(target, func(t *testing.T) {
			handler := newEventTestEngine(&fakeEventApp{})

			recorder := performEventRequest(handler, http.MethodGet, target, "", "")

			if recorder.Code != http.StatusBadRequest {
				t.Errorf("status = %d, want %d", recorder.Code, http.StatusBadRequest)
			}
		})
	}
}

func TestGetTagsIsNotShadowedByEventIDRoute(t *testing.T) {
	handler := newEventTestEngine(&fakeEventApp{})
	token := signEventToken(t, "Editor", eventPermissionRead)

	recorder := performEventRequest(handler, http.MethodGet, "/api/v1/event/tags", token, "")

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}
	if recorder.Body.String() != `["Bouldering","Free"]` {
		t.Errorf("body = %s, want tag names", recorder.Body.String())
	}
}

func TestEventsDomainServesFrontend(t *testing.T) {
	const frontendIndexContent = "events index"

	workingDirectory := t.TempDir()
	writeTestFile(t, filepath.Join(workingDirectory, eventsFrontendDirectory, "index.html"), frontendIndexContent)
	t.Chdir(workingDirectory)

	tests := []struct {
		name   string
		target string
	}{
		{"existing event", "/" + eventTestExistingSlug},
		{"missing event", "/no-such-event"},
		{"root", "/"},
		{"nested path", "/" + eventTestExistingSlug + "/extra"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			handler := newEventTestEngine(&fakeEventApp{})

			recorder := performEventRequest(handler, http.MethodGet, test.target, "", "")

			if recorder.Code != http.StatusOK {
				t.Fatalf("status = %d, want %d", recorder.Code, http.StatusOK)
			}
			if body := recorder.Body.String(); body != frontendIndexContent {
				t.Errorf("body = %q, want %q", body, frontendIndexContent)
			}
		})
	}
}
