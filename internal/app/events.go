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
	"strings"
	"time"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/store"
)

const (
	eventsTimezoneName    = "America/Chicago"
	eventsFeedTitle       = "OutClimb Events"
	eventsFeedLink        = "https://events.outclimb.gay/"
	eventsFeedDescription = "Upcoming events from OutClimb"
)

var (
	ErrEventNotFound = errors.New("event not found")
	ErrInvalidEvent  = errors.New("invalid event")

	ErrInvalidDateRange = errors.New("end date must be after start date")
)

func (a *appLayer) GetEventFeed(startDate, endDate *time.Time, includePast bool) (*models.EventFeedInternal, error) {
	if startDate != nil && endDate != nil && !endDate.After(*startDate) {
		return nil, ErrInvalidDateRange
	}

	centralTime, err := time.LoadLocation(eventsTimezoneName)
	if err != nil {
		return nil, err
	}

	var start *time.Time
	if startDate != nil {
		startOfStartDate := startOfDayIn(*startDate, centralTime)
		start = &startOfStartDate
	} else if !includePast {
		now := time.Now()
		start = &now
	}

	var end *time.Time
	if endDate != nil {
		startOfEndDate := startOfDayIn(*endDate, centralTime)
		end = &startOfEndDate
	}

	events, err := a.store.GetEventsInRange(start, end)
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

	bodyHTML, err := RenderBodyHTML(storedEvent.Body)
	if err != nil {
		return nil, err
	}
	event.BodyHTML = bodyHTML

	return event, nil
}

func (a *appLayer) internalizeEvent(storedEvent *store.Event) (*models.EventInternal, error) {
	event := &models.EventInternal{}
	event.Internalize(storedEvent)

	featuredImageURL, featuredImageType, err := a.resolveAssetURLAndType(storedEvent.FeaturedImage)
	if err != nil {
		return &models.EventInternal{}, err
	}
	event.FeaturedImageURL = featuredImageURL
	event.FeaturedImageType = featuredImageType

	featuredImageHighResURL, _, err := a.resolveAssetURLAndType(storedEvent.FeaturedImageHighRes)
	if err != nil {
		return &models.EventInternal{}, err
	}
	event.FeaturedImageHighResURL = featuredImageHighResURL

	return event, nil
}

func (a *appLayer) CreateEvent(user *models.UserInternal, title, slug string, startsAt, endsAt time.Time, locationID *uint, locationName, address, city, state, zip string, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.EventLinkInternal) (*models.EventInternal, error) {
	tags = normalizeTags(tags)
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
	tags = normalizeTags(tags)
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

func (a *appLayer) GetEvent(id uint, slug string) (*models.EventInternal, error) {
	var event *store.Event
	var err error

	if id != 0 {
		event, err = a.store.GetEvent(id)
	} else if slug != "" {
		event, err = a.store.GetEventWithSlug(slug)
	}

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
		if len(strings.TrimSpace(text.value)) == 0 {
			return newInvalidEventError(text.field + " is required")
		}
	}

	if startsAt.IsZero() || endsAt.IsZero() {
		return newInvalidEventError("start and end times are required")
	}

	if !endsAt.After(startsAt) {
		return newInvalidEventError("end time must be after start time")
	}

	featuredImageProblem, err := a.findFeaturedImageProblem(featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText)
	if err != nil {
		return err
	}
	if featuredImageProblem != "" {
		return newInvalidEventError(featuredImageProblem)
	}

	if problem := findTagProblem(tags); problem != "" {
		return newInvalidEventError(problem)
	}

	for _, link := range links {
		if problem := findLinkProblem(link.Label, link.URL); problem != "" {
			return newInvalidEventError(problem)
		}
	}

	return nil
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
		label, linkURL := normalizeLink(link.Label, link.URL)
		normalized[i] = models.EventLinkInternal{Label: label, URL: linkURL}
	}

	return normalized
}

func buildStoreEventLinks(links []models.EventLinkInternal) []store.EventLink {
	storeLinks := make([]store.EventLink, len(links))
	for i, link := range links {
		storeLinks[i] = store.EventLink{Label: link.Label, URL: link.URL}
	}

	return storeLinks
}
