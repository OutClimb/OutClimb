//
// Post Response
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

package responses

import (
	"encoding/xml"
	"strconv"
	"time"

	"github.com/OutClimb/OutClimb/internal/app/models"
)

type PostFeedPublic struct {
	XMLName xml.Name          `xml:"rss"`
	Version string            `xml:"version,attr"`
	Channel postChannelPublic `xml:"channel"`
}

type postChannelPublic struct {
	Title       string       `xml:"title"`
	Link        string       `xml:"link"`
	Description string       `xml:"description"`
	Items       []PostPublic `xml:"item"`
}

type PostPublic struct {
	Title          string              `xml:"title"`
	Link           string              `xml:"link"`
	Description    string              `xml:"description"`
	Author         string              `xml:"author"`
	PubDate        string              `xml:"pubDate,omitempty"`
	GUID           guidPublic          `xml:"guid"`
	ContentEncoded *cdataContent       `xml:"http://purl.org/rss/1.0/modules/content/ encoded"`
	MediaContent   *mediaContentPublic `xml:"http://www.rssboard.org/media-rss content"`
	Categories     []string            `xml:"category"`
}

func (f *PostFeedPublic) Publicize(feed *models.PostFeedInternal, blogDomain *string) {
	centralTime, err := time.LoadLocation(feedTimezoneName)
	if err != nil {
		centralTime = time.UTC
	}

	f.Version = "2.0"
	f.Channel.Title = feed.Title
	f.Channel.Link = feed.Link
	f.Channel.Description = feed.Description
	f.Channel.Items = make([]PostPublic, 0, len(feed.Posts))
	for _, post := range feed.Posts {
		item := PostPublic{
			Title:       post.Title,
			Link:        "https://" + *blogDomain + "/" + post.Slug,
			Description: post.Excerpt,
			GUID:        guidPublic{Value: "post-" + strconv.FormatUint(uint64(post.ID), 10)},
			Categories:  post.Tags,
		}
		if post.AuthoredBy != "" {
			item.Author = post.AuthoredBy
		}
		if post.PublishedAt != nil {
			item.PubDate = post.PublishedAt.In(centralTime).Format(time.RFC1123Z)
		}
		if post.BodyHTML != "" {
			item.ContentEncoded = &cdataContent{Inner: []byte("<![CDATA[" + post.BodyHTML + "]]>")}
		}
		if post.FeaturedImageURL != "" {
			item.MediaContent = &mediaContentPublic{URL: post.FeaturedImageURL, Type: post.FeaturedImageType, Description: post.FeaturedImageAltText}
		}
		f.Channel.Items = append(f.Channel.Items, item)
	}
}

type PostRequestPublic struct {
	Title                       string           `json:"title"`
	Slug                        string           `json:"slug"`
	AuthoredBy                  string           `json:"authoredBy"`
	PublishedAt                 *time.Time       `json:"publishedAt"`
	FeaturedImageAssetID        *uint            `json:"featuredImageAssetId"`
	FeaturedImageHighResAssetID *uint            `json:"featuredImageHighResAssetId"`
	FeaturedImageAltText        string           `json:"featuredImageAltText"`
	Excerpt                     string           `json:"excerpt"`
	Body                        string           `json:"body"`
	Tags                        []string         `json:"tags"`
	Links                       []PostLinkPublic `json:"links"`
}

type PostLinkPublic struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

func (r *PostRequestPublic) InternalizeLinks() []models.PostLinkInternal {
	links := make([]models.PostLinkInternal, len(r.Links))
	for i, link := range r.Links {
		links[i] = models.PostLinkInternal{Label: link.Label, URL: link.URL}
	}

	return links
}

type postFeaturedImageResponsePublic struct {
	AssetID        uint   `json:"assetId"`
	URL            string `json:"url"`
	HighResAssetID *uint  `json:"highResAssetId"`
	HighResURL     string `json:"highResUrl"`
	AltText        string `json:"altText"`
}

type PostResponsePublic struct {
	ID            uint                             `json:"id"`
	Title         string                           `json:"title"`
	Slug          string                           `json:"slug"`
	AuthoredBy    string                           `json:"authoredBy"`
	PublishedAt   *time.Time                       `json:"publishedAt"`
	FeaturedImage *postFeaturedImageResponsePublic `json:"featuredImage"`
	Excerpt       string                           `json:"excerpt"`
	Body          string                           `json:"body"`
	Tags          []string                         `json:"tags"`
	Links         []PostLinkPublic                 `json:"links"`
}

func (p *PostResponsePublic) Publicize(post *models.PostInternal) {
	p.ID = post.ID
	p.Title = post.Title
	p.Slug = post.Slug
	p.AuthoredBy = post.AuthoredBy
	p.PublishedAt = post.PublishedAt
	if post.FeaturedImageAssetID != nil {
		p.FeaturedImage = &postFeaturedImageResponsePublic{
			AssetID:        *post.FeaturedImageAssetID,
			URL:            post.FeaturedImageURL,
			HighResAssetID: post.FeaturedImageHighResAssetID,
			HighResURL:     post.FeaturedImageHighResURL,
			AltText:        post.FeaturedImageAltText,
		}
	}
	p.Excerpt = post.Excerpt
	p.Body = post.Body
	p.Tags = post.Tags

	p.Links = make([]PostLinkPublic, len(post.Links))
	for i, link := range post.Links {
		p.Links[i] = PostLinkPublic{Label: link.Label, URL: link.URL}
	}
}
