//
// Events App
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
	"errors"
	"fmt"
	"mime"
	"net/url"
	"path"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/store"
)

const (
	eventsTimezoneName      = "America/Chicago"
	eventsFeedTitle         = "OutClimb Events"
	eventsFeedLink          = "https://outclimb.gay/events"
	eventsFeedDescription   = "Upcoming events from OutClimb"
	maxEventTagLength       = 50
	maxEventLinkLabelLength = 100
	maxEventLinkURLLength   = 2048
	eventLinkURLScheme      = "https"
)

var (
	ErrEventNotFound = errors.New("event not found")
	ErrInvalidEvent  = errors.New("invalid event")

	ErrInvalidDateRange = errors.New("end date must be after start date")
)

// GetEventFeed returns events starting on or after startDate and before endDate,
// where both are calendar dates in the events timezone. A nil startDate means
// now, and a nil endDate means no upper bound.
func (a *appLayer) GetEventFeed(startDate, endDate *time.Time) (*models.EventFeedInternal, error) {
	if startDate != nil && endDate != nil && !endDate.After(*startDate) {
		return nil, ErrInvalidDateRange
	}

	centralTime, err := time.LoadLocation(eventsTimezoneName)
	if err != nil {
		return nil, err
	}

	start := time.Now()
	if startDate != nil {
		start = startOfDayIn(*startDate, centralTime)
	}

	var events *[]store.Event
	if endDate == nil {
		events, err = a.store.GetEventsStartingFrom(start)
	} else {
		events, err = a.store.GetEventsBetween(start, startOfDayIn(*endDate, centralTime))
	}
	if err != nil {
		return nil, err
	}

	return a.buildEventFeed(events)
}

func startOfDayIn(date time.Time, location *time.Location) time.Time {
	return time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, location)
}

func (a *appLayer) buildEventFeed(events *[]store.Event) (*models.EventFeedInternal, error) {
	feed := &models.EventFeedInternal{
		Title:       eventsFeedTitle,
		Link:        eventsFeedLink,
		Description: eventsFeedDescription,
		Events:      make([]*models.EventInternal, 0, len(*events)),
	}

	for i := range *events {
		event, err := a.buildFeedEvent(&(*events)[i])
		if err != nil {
			return nil, err
		}
		feed.Events = append(feed.Events, event)
	}

	return feed, nil
}

func (a *appLayer) buildFeedEvent(storedEvent *store.Event) (*models.EventInternal, error) {
	event, err := a.internalizeEvent(storedEvent)
	if err != nil {
		return nil, err
	}

	bodyHTML, err := RenderEventBodyHTML(storedEvent.Body)
	if err != nil {
		return nil, err
	}
	event.BodyHTML = bodyHTML

	return event, nil
}

func (a *appLayer) attachFeaturedImage(event *models.EventInternal, storedEvent *store.Event) error {
	if storedEvent.FeaturedImage == nil {
		return nil
	}

	imageURL, err := a.store.FindAsset(storedEvent.FeaturedImage.FileName)
	if err != nil {
		return err
	}

	event.FeaturedImageURL = imageURL
	event.FeaturedImageType = mime.TypeByExtension(path.Ext(storedEvent.FeaturedImage.FileName))

	return nil
}

func (a *appLayer) attachFeaturedImageHighRes(event *models.EventInternal, storedEvent *store.Event) error {
	if storedEvent.FeaturedImageHighRes == nil {
		return nil
	}

	imageURL, err := a.store.FindAsset(storedEvent.FeaturedImageHighRes.FileName)
	if err != nil {
		return err
	}

	event.FeaturedImageHighResURL = imageURL

	return nil
}

func (a *appLayer) internalizeEvent(storedEvent *store.Event) (*models.EventInternal, error) {
	event := &models.EventInternal{}
	event.Internalize(storedEvent)

	if err := a.attachFeaturedImage(event, storedEvent); err != nil {
		return &models.EventInternal{}, err
	}

	if err := a.attachFeaturedImageHighRes(event, storedEvent); err != nil {
		return &models.EventInternal{}, err
	}

	return event, nil
}

func (a *appLayer) CreateEvent(user *models.UserInternal, title, slug string, startsAt, endsAt time.Time, locationID *uint, locationName, address, city, state, zip string, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.EventLinkInternal) (*models.EventInternal, error) {
	tags = normalizeEventTags(tags)
	links = normalizeEventLinks(links)
	if err := a.validateEvent(title, slug, startsAt, endsAt, locationName, address, city, state, zip, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, links); err != nil {
		return &models.EventInternal{}, err
	}

	event, err := a.store.CreateEvent(user.Username, title, slug, startsAt, endsAt, locationID, locationName, address, city, state, zip, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, buildStoreEventLinks(links))
	if err != nil {
		return &models.EventInternal{}, err
	}

	return a.internalizeEvent(event)
}

func (a *appLayer) UpdateEvent(user *models.UserInternal, id uint, title, slug string, startsAt, endsAt time.Time, locationID *uint, locationName, address, city, state, zip string, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.EventLinkInternal) (*models.EventInternal, error) {
	tags = normalizeEventTags(tags)
	links = normalizeEventLinks(links)
	if err := a.validateEvent(title, slug, startsAt, endsAt, locationName, address, city, state, zip, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, links); err != nil {
		return &models.EventInternal{}, err
	}

	event, err := a.store.UpdateEvent(id, user.Username, title, slug, startsAt, endsAt, locationID, locationName, address, city, state, zip, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, buildStoreEventLinks(links))
	if err != nil {
		return &models.EventInternal{}, translateEventStoreError(err)
	}

	return a.internalizeEvent(event)
}

func (a *appLayer) DeleteEvent(id uint) error {
	return translateEventStoreError(a.store.DeleteEvent(id))
}

func (a *appLayer) EventExistsWithSlug(slug string) (bool, error) {
	return a.store.EventExistsWithSlug(slug)
}

func (a *appLayer) GetEvent(id uint) (*models.EventInternal, error) {
	event, err := a.store.GetEvent(id)
	if err != nil {
		return &models.EventInternal{}, translateEventStoreError(err)
	}

	return a.internalizeEvent(event)
}

func (a *appLayer) GetAllEvents() (*[]models.EventInternal, error) {
	events, err := a.store.GetAllEvents()
	if err != nil {
		return &[]models.EventInternal{}, err
	}

	eventsInternal := make([]models.EventInternal, len(*events))
	for i := range *events {
		event, err := a.internalizeEvent(&(*events)[i])
		if err != nil {
			return &[]models.EventInternal{}, err
		}
		eventsInternal[i] = *event
	}

	return &eventsInternal, nil
}

func translateEventStoreError(err error) error {
	if errors.Is(err, store.ErrEventNotFound) {
		return ErrEventNotFound
	}

	return err
}

func newInvalidEventError(reason string) error {
	return fmt.Errorf("%w: %s", ErrInvalidEvent, reason)
}

func (a *appLayer) validateEvent(title, slug string, startsAt, endsAt time.Time, locationName, address, city, state, zip string, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.EventLinkInternal) error {
	requiredTexts := []struct {
		field string
		value string
	}{
		{"title", title},
		{"slug", slug},
		{"location name", locationName},
		{"address", address},
		{"city", city},
		{"state", state},
		{"zip", zip},
		{"excerpt", excerpt},
		{"body", body},
	}
	for _, text := range requiredTexts {
		if len(text.value) == 0 {
			return newInvalidEventError(text.field + " is required")
		}
	}

	if startsAt.IsZero() || endsAt.IsZero() {
		return newInvalidEventError("start and end times are required")
	}

	if !endsAt.After(startsAt) {
		return newInvalidEventError("end time must be after start time")
	}

	if err := a.validateEventFeaturedImage(featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText); err != nil {
		return err
	}

	for _, tag := range tags {
		if utf8.RuneCountInString(tag) > maxEventTagLength {
			return newInvalidEventError(fmt.Sprintf("tag %q is longer than %d characters", tag, maxEventTagLength))
		}
	}

	for _, link := range links {
		if err := validateEventLink(link); err != nil {
			return err
		}
	}

	return nil
}

func (a *appLayer) validateEventFeaturedImage(featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText string) error {
	if featuredImageAssetID == nil {
		if featuredImageHighResAssetID != nil {
			return newInvalidEventError("high resolution featured image requires a featured image")
		}
		return nil
	}

	if len(featuredImageAltText) == 0 {
		return newInvalidEventError("featured image alt text is required")
	}

	if err := a.validateEventAssetExists(*featuredImageAssetID, "featured image"); err != nil {
		return err
	}

	if featuredImageHighResAssetID == nil {
		return nil
	}

	return a.validateEventAssetExists(*featuredImageHighResAssetID, "high resolution featured image")
}

func (a *appLayer) validateEventAssetExists(assetID uint, field string) error {
	if _, err := a.store.GetAsset(assetID); err != nil {
		if errors.Is(err, store.ErrAssetNotFound) {
			return newInvalidEventError(field + " does not exist")
		}
		return err
	}

	return nil
}

func normalizeEventTags(tags []string) []string {
	normalized := make([]string, 0, len(tags))
	seen := map[string]bool{}

	for _, tag := range tags {
		trimmed := strings.Join(strings.Fields(tag), " ")
		key := strings.ToLower(trimmed)
		if trimmed == "" || seen[key] {
			continue
		}
		seen[key] = true
		normalized = append(normalized, trimmed)
	}

	return normalized
}

func (a *appLayer) GetAllTags() ([]string, error) {
	tags, err := a.store.GetAllTags()
	if err != nil {
		return []string{}, err
	}

	names := make([]string, len(*tags))
	for i, tag := range *tags {
		names[i] = tag.Name
	}

	return names, nil
}

func normalizeEventLinks(links []models.EventLinkInternal) []models.EventLinkInternal {
	normalized := make([]models.EventLinkInternal, len(links))
	for i, link := range links {
		normalized[i] = models.EventLinkInternal{
			Label: strings.Join(strings.Fields(link.Label), " "),
			URL:   strings.TrimSpace(link.URL),
		}
	}

	return normalized
}

func validateEventLink(link models.EventLinkInternal) error {
	if link.Label == "" {
		return newInvalidEventError("link label is required")
	}

	if utf8.RuneCountInString(link.Label) > maxEventLinkLabelLength {
		return newInvalidEventError(fmt.Sprintf("link label %q is longer than %d characters", link.Label, maxEventLinkLabelLength))
	}

	if len(link.URL) > maxEventLinkURLLength {
		return newInvalidEventError(fmt.Sprintf("link URL for %q is longer than %d characters", link.Label, maxEventLinkURLLength))
	}

	parsedURL, err := url.Parse(link.URL)
	if err != nil || parsedURL.Scheme != eventLinkURLScheme || parsedURL.Host == "" {
		return newInvalidEventError(fmt.Sprintf("link URL for %q must be a valid https URL", link.Label))
	}

	return nil
}

func buildStoreEventLinks(links []models.EventLinkInternal) []store.EventLink {
	storeLinks := make([]store.EventLink, len(links))
	for i, link := range links {
		storeLinks[i] = store.EventLink{Label: link.Label, URL: link.URL}
	}

	return storeLinks
}
