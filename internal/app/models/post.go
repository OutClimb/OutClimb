package models

import (
	"time"

	"github.com/OutClimb/OutClimb/internal/store"
)

type PostInternal struct {
	ID                          uint
	Title                       string
	Slug                        string
	AuthoredBy                  string
	PublishedAt                 *time.Time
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
	Links                       []PostLinkInternal
}

type PostLinkInternal struct {
	Label string
	URL   string
}

func (p *PostInternal) Internalize(post *store.Post) {
	p.ID = post.ID
	p.Title = post.Title
	p.Slug = post.Slug
	if post.AuthoredBy != nil {
		p.AuthoredBy = *post.AuthoredBy
	}
	p.PublishedAt = post.PublishedAt
	p.FeaturedImageAssetID = post.FeaturedImageAssetID
	p.FeaturedImageHighResAssetID = post.FeaturedImageHighResAssetID
	p.FeaturedImageAltText = post.FeaturedImageAltText
	p.Excerpt = post.Excerpt
	p.Body = post.Body

	p.Tags = make([]string, len(post.Tags))
	for i, tag := range post.Tags {
		p.Tags[i] = tag.Name
	}

	p.Links = make([]PostLinkInternal, len(post.Links))
	for i, link := range post.Links {
		p.Links[i] = PostLinkInternal{Label: link.Label, URL: link.URL}
	}
}

type PostFeedInternal struct {
	Title       string
	Link        string
	Description string
	Posts       []*PostInternal
}
