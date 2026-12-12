//
// Post Store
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

package store

import (
	"errors"
	"time"

	"gorm.io/gorm"
)

var ErrPostNotFound = errors.New("post not found")

type Post struct {
	StandardAudit
	Title                       string
	Slug                        string
	AuthoredBy                  *string
	PublishedAt                 *time.Time
	FeaturedImageAssetID        *uint
	FeaturedImage               *Asset `gorm:"foreignKey:FeaturedImageAssetID"`
	FeaturedImageHighResAssetID *uint
	FeaturedImageHighRes        *Asset `gorm:"foreignKey:FeaturedImageHighResAssetID"`
	FeaturedImageAltText        string
	Excerpt                     string
	Body                        string
	Tags                        []Tag `gorm:"many2many:post_tags"`
	Links                       []PostLink
}

func (s *storeLayer) CreatePost(createdBy, title, slug, authoredBy string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tagNames []string, links []PostLink) (*Post, error) {
	post := Post{
		Title:                       title,
		Slug:                        slug,
		AuthoredBy:                  &authoredBy,
		PublishedAt:                 publishedAt,
		FeaturedImageAssetID:        featuredImageAssetID,
		FeaturedImageHighResAssetID: featuredImageHighResAssetID,
		FeaturedImageAltText:        featuredImageAltText,
		Excerpt:                     excerpt,
		Body:                        body,
	}

	post.CreatedBy = createdBy
	post.UpdatedBy = createdBy

	err := s.db.Transaction(func(tx *gorm.DB) error {
		if result := tx.Create(&post); result.Error != nil {
			return result.Error
		}

		if err := replacePostTags(tx, &post, tagNames); err != nil {
			return err
		}

		return replacePostLinks(tx, post.ID, links)
	})
	if err != nil {
		return nil, err
	}

	return s.GetPost(post.ID)
}

func (s *storeLayer) DeletePost(id uint) error {
	result := s.db.Delete(&Post{}, id)
	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return ErrPostNotFound
	}

	return nil
}

func (s *storeLayer) PostExistsWithSlug(slug string) (bool, error) {
	var count int64

	if result := s.db.Model(&Post{}).Where("slug = ?", slug).Count(&count); result.Error != nil {
		return false, result.Error
	}

	return count > 0, nil
}

func (s *storeLayer) GetAllPosts() (*[]Post, error) {
	posts := []Post{}

	if result := s.db.Preload("FeaturedImage").Preload("FeaturedImageHighRes").Preload("Tags", orderTagsByName).Preload("Links", orderPostLinksByPosition).Order("published_at DESC").Find(&posts); result.Error != nil {
		return &[]Post{}, result.Error
	}

	return &posts, nil
}

func (s *storeLayer) GetAllPublishedPosts() (*[]Post, error) {
	posts := []Post{}

	if result := s.db.Preload("FeaturedImage").Preload("FeaturedImageHighRes").Preload("Tags", orderTagsByName).Preload("Links", orderPostLinksByPosition).Order("published_at DESC").Where("published_at < NOW()").Find(&posts); result.Error != nil {
		return &[]Post{}, result.Error
	}

	return &posts, nil
}

func (s *storeLayer) GetPost(id uint) (*Post, error) {
	post := Post{}

	if result := s.db.Preload("FeaturedImage").Preload("FeaturedImageHighRes").Preload("Tags", orderTagsByName).Preload("Links", orderPostLinksByPosition).First(&post, id); result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return &Post{}, ErrPostNotFound
		}
		return &Post{}, result.Error
	}

	return &post, nil
}

func (s *storeLayer) GetPostWithSlug(slug string) (*Post, error) {
	post := Post{}

	if result := s.db.Preload("FeaturedImage").Preload("FeaturedImageHighRes").Preload("Tags", orderTagsByName).Preload("Links", orderPostLinksByPosition).Where("slug = ?", slug).First(&post); result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return &Post{}, ErrPostNotFound
		}
		return &Post{}, result.Error
	}

	return &post, nil
}

func (s *storeLayer) UpdatePost(id uint, updatedBy, title, slug, authoredBy string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tagNames []string, links []PostLink) (*Post, error) {
	post, err := s.GetPost(id)
	if err != nil {
		return nil, err
	}

	post.UpdatedBy = updatedBy
	post.Title = title
	post.Slug = slug
	post.AuthoredBy = &authoredBy
	post.PublishedAt = publishedAt
	post.FeaturedImageAssetID = featuredImageAssetID
	post.FeaturedImageHighResAssetID = featuredImageHighResAssetID
	post.FeaturedImageAltText = featuredImageAltText
	post.Excerpt = excerpt
	post.Body = body

	err = s.db.Transaction(func(tx *gorm.DB) error {
		if result := tx.Omit("FeaturedImage", "FeaturedImageHighRes", "Tags", "Links").Save(post); result.Error != nil {
			return result.Error
		}

		if err := replacePostTags(tx, post, tagNames); err != nil {
			return err
		}

		return replacePostLinks(tx, post.ID, links)
	})
	if err != nil {
		return nil, err
	}

	return s.GetPost(id)
}
