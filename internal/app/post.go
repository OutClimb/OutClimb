//
// Post App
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
	postsFeedTitle       = "OutClimb Blog Posts"
	postsFeedLink        = "https://blog.outclimb.gay/"
	postsFeedDescription = "Blog posts from OutClimb"
)

var (
	ErrPostNotFound = errors.New("post not found")
	ErrInvalidPost  = errors.New("invalid post")
)

func (a *appLayer) GetPostFeed() (*models.PostFeedInternal, error) {
	posts, err := a.store.GetAllPublishedPosts()
	if err != nil {
		return nil, err
	}

	return a.buildPostFeed(posts)
}

func (a *appLayer) buildPostFeed(posts *[]store.Post) (*models.PostFeedInternal, error) {
	feed := &models.PostFeedInternal{
		Title:       postsFeedTitle,
		Link:        postsFeedLink,
		Description: postsFeedDescription,
		Posts:       make([]*models.PostInternal, 0, len(*posts)),
	}

	for i := range *posts {
		post, err := a.buildFeedPost(&(*posts)[i])
		if err != nil {
			return nil, err
		}
		feed.Posts = append(feed.Posts, post)
	}

	return feed, nil
}

func (a *appLayer) buildFeedPost(storedPost *store.Post) (*models.PostInternal, error) {
	post, err := a.internalizePost(storedPost)
	if err != nil {
		return nil, err
	}

	bodyHTML, err := RenderBodyHTML(storedPost.Body)
	if err != nil {
		return nil, err
	}
	post.BodyHTML = bodyHTML

	return post, nil
}

func (a *appLayer) internalizePost(storedPost *store.Post) (*models.PostInternal, error) {
	post := &models.PostInternal{}
	post.Internalize(storedPost)

	featuredImageURL, featuredImageType, err := a.resolveAssetURLAndType(storedPost.FeaturedImage)
	if err != nil {
		return &models.PostInternal{}, err
	}
	post.FeaturedImageURL = featuredImageURL
	post.FeaturedImageType = featuredImageType

	featuredImageHighResURL, _, err := a.resolveAssetURLAndType(storedPost.FeaturedImageHighRes)
	if err != nil {
		return &models.PostInternal{}, err
	}
	post.FeaturedImageHighResURL = featuredImageHighResURL

	return post, nil
}

func (a *appLayer) CreatePost(user *models.UserInternal, title, slug, authoredBy string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.PostLinkInternal) (*models.PostInternal, error) {
	tags = normalizeTags(tags)
	links = normalizePostLinks(links)
	if err := a.validatePost(title, slug, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, links); err != nil {
		return &models.PostInternal{}, err
	}

	post, err := a.store.CreatePost(user.Username, title, slug, authoredBy, publishedAt, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, buildStorePostLinks(links))
	if err != nil {
		return &models.PostInternal{}, err
	}

	return a.internalizePost(post)
}

func (a *appLayer) UpdatePost(user *models.UserInternal, id uint, title, slug, authoredBy string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.PostLinkInternal) (*models.PostInternal, error) {
	tags = normalizeTags(tags)
	links = normalizePostLinks(links)
	if err := a.validatePost(title, slug, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, links); err != nil {
		return &models.PostInternal{}, err
	}

	post, err := a.store.UpdatePost(id, user.Username, title, slug, authoredBy, publishedAt, featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText, excerpt, body, tags, buildStorePostLinks(links))
	if err != nil {
		return &models.PostInternal{}, translatePostStoreError(err)
	}

	return a.internalizePost(post)
}

func (a *appLayer) DeletePost(id uint) error {
	return translatePostStoreError(a.store.DeletePost(id))
}

func (a *appLayer) PostExistsWithSlug(slug string) (bool, error) {
	return a.store.PostExistsWithSlug(slug)
}

func (a *appLayer) GetPost(id uint) (*models.PostInternal, error) {
	post, err := a.store.GetPost(id)
	if err != nil {
		return &models.PostInternal{}, translatePostStoreError(err)
	}

	return a.internalizePost(post)
}

func (a *appLayer) GetPublishedPost(id uint, slug string) (*models.PostInternal, error) {
	var post *store.Post
	var err error

	if id != 0 {
		post, err = a.store.GetPost(id)
	} else if slug != "" {
		post, err = a.store.GetPostWithSlug(slug)
	}

	if err != nil {
		return &models.PostInternal{}, translatePostStoreError(err)
	}

	if post.PublishedAt == nil || post.PublishedAt.After(time.Now()) {
		return &models.PostInternal{}, ErrPostNotFound
	}

	return a.internalizePost(post)
}

func (a *appLayer) GetAllPosts(includeDraftsAndScheduled bool) (*[]models.PostInternal, error) {
	var posts *[]store.Post
	var err error
	if includeDraftsAndScheduled {
		posts, err = a.store.GetAllPosts()
	} else {
		posts, err = a.store.GetAllPublishedPosts()
	}
	if err != nil {
		return &[]models.PostInternal{}, err
	}

	postsInternal := make([]models.PostInternal, len(*posts))
	for i := range *posts {
		post, err := a.internalizePost(&(*posts)[i])
		if err != nil {
			return &[]models.PostInternal{}, err
		}
		postsInternal[i] = *post
	}

	return &postsInternal, nil
}

func translatePostStoreError(err error) error {
	if errors.Is(err, store.ErrPostNotFound) {
		return ErrPostNotFound
	}

	return err
}

func newInvalidPostError(reason string) error {
	return fmt.Errorf("%w: %s", ErrInvalidPost, reason)
}

func (a *appLayer) validatePost(title, slug string, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tags []string, links []models.PostLinkInternal) error {
	requiredTexts := []struct {
		field string
		value string
	}{
		{"title", title},
		{"slug", slug},
		{"excerpt", excerpt},
		{"body", body},
	}
	for _, text := range requiredTexts {
		if len(strings.TrimSpace(text.value)) == 0 {
			return newInvalidPostError(text.field + " is required")
		}
	}

	featuredImageProblem, err := a.findFeaturedImageProblem(featuredImageAssetID, featuredImageHighResAssetID, featuredImageAltText)
	if err != nil {
		return err
	}
	if featuredImageProblem != "" {
		return newInvalidPostError(featuredImageProblem)
	}

	if problem := findTagProblem(tags); problem != "" {
		return newInvalidPostError(problem)
	}

	for _, link := range links {
		if problem := findLinkProblem(link.Label, link.URL); problem != "" {
			return newInvalidPostError(problem)
		}
	}

	return nil
}

func normalizePostLinks(links []models.PostLinkInternal) []models.PostLinkInternal {
	normalized := make([]models.PostLinkInternal, len(links))
	for i, link := range links {
		label, linkURL := normalizeLink(link.Label, link.URL)
		normalized[i] = models.PostLinkInternal{Label: label, URL: linkURL}
	}

	return normalized
}

func buildStorePostLinks(links []models.PostLinkInternal) []store.PostLink {
	storeLinks := make([]store.PostLink, len(links))
	for i, link := range links {
		storeLinks[i] = store.PostLink{Label: link.Label, URL: link.URL}
	}

	return storeLinks
}
