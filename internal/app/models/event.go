package models

import (
	"time"

	"github.com/OutClimb/OutClimb/internal/store"
)

type EventInternal struct {
	ID                          uint
	Title                       string
	Slug                        string
	StartsAt                    time.Time
	EndsAt                      time.Time
	LocationID                  *uint
	LocationName                string
	Address                     string
	City                        string
	State                       string
	Zip                         string
	FeaturedImageAssetID        *uint
	FeaturedImageAltText        string
	FeaturedImageURL            string
	FeaturedImageType           string
	FeaturedImageHighResAssetID *uint
	FeaturedImageHighResURL     string
	Excerpt                     string
	Body                        string
	BodyHTML                    string
	Tags                        []string
	Links                       []EventLinkInternal
}

type EventLinkInternal struct {
	Label string
	URL   string
}

func (e *EventInternal) Internalize(event *store.Event) {
	e.ID = event.ID
	e.Title = event.Title
	e.Slug = event.Slug
	e.StartsAt = event.StartsAt
	e.EndsAt = event.EndsAt
	e.LocationID = event.LocationID
	e.LocationName = event.LocationName
	e.Address = event.Address
	e.City = event.City
	e.State = event.State
	e.Zip = event.Zip
	e.FeaturedImageAssetID = event.FeaturedImageAssetID
	e.FeaturedImageHighResAssetID = event.FeaturedImageHighResAssetID
	e.FeaturedImageAltText = event.FeaturedImageAltText
	e.Excerpt = event.Excerpt
	e.Body = event.Body

	e.Tags = make([]string, len(event.Tags))
	for i, tag := range event.Tags {
		e.Tags[i] = tag.Name
	}

	e.Links = make([]EventLinkInternal, len(event.Links))
	for i, link := range event.Links {
		e.Links[i] = EventLinkInternal{Label: link.Label, URL: link.URL}
	}
}

type EventFeedInternal struct {
	Title       string
	Link        string
	Description string
	Events      []*EventInternal
}
