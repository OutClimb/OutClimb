//
// Post Route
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
	"encoding/json"
	"encoding/xml"
	"errors"
	"log/slog"
	"net/http"
	"strconv"

	"github.com/OutClimb/OutClimb/internal/app"
	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/http/middleware"
	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/gin-gonic/gin"
)

func (h *httpLayer) getPostFeed(c *gin.Context) {
	feed, err := h.app.GetPostFeed()
	if err != nil {
		slog.Error("Unable to fetch posts", "err", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch posts"})
		return
	}

	var resp responses.PostFeedPublic
	resp.Publicize(feed, &h.config.BlogDomain)

	output, err := xml.MarshalIndent(resp, "", "  ")
	if err != nil {
		slog.Error("Failed to generate response", "err", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate response"})
		return
	}

	c.Data(http.StatusOK, "application/rss+xml; charset=utf-8", append([]byte(xml.Header), output...))
}

func (h *httpLayer) createPost(c *gin.Context) {
	userClaim, _ := c.MustGet("user").(middleware.JwtUserClaim)
	user, err := h.app.GetUser(userClaim.ID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	body, ok := parsePostRequest(c)
	if !ok {
		return
	}

	post, err := h.app.CreatePost(user, body.Title, body.Slug, body.AuthoredBy, body.PublishedAt, body.FeaturedImageAssetID, body.FeaturedImageHighResAssetID, body.FeaturedImageAltText, body.Excerpt, body.Body, body.Tags, body.InternalizeLinks())
	if err != nil {
		respondWithPostError(c, err, "Unable to create post")
		return
	}

	respondWithPost(c, post)
}

func (h *httpLayer) updatePost(c *gin.Context) {
	userClaim, _ := c.MustGet("user").(middleware.JwtUserClaim)
	user, err := h.app.GetUser(userClaim.ID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id, ok := parsePostID(c)
	if !ok {
		return
	}

	body, ok := parsePostRequest(c)
	if !ok {
		return
	}

	post, err := h.app.UpdatePost(user, id, body.Title, body.Slug, body.AuthoredBy, body.PublishedAt, body.FeaturedImageAssetID, body.FeaturedImageHighResAssetID, body.FeaturedImageAltText, body.Excerpt, body.Body, body.Tags, body.InternalizeLinks())
	if err != nil {
		respondWithPostError(c, err, "Unable to update post")
		return
	}

	respondWithPost(c, post)
}

func (h *httpLayer) deletePost(c *gin.Context) {
	id, ok := parsePostID(c)
	if !ok {
		return
	}

	if err := h.app.DeletePost(id); err != nil {
		respondWithPostError(c, err, "Unable to delete post")
		return
	}

	c.JSON(http.StatusOK, gin.H{})
}

func (h *httpLayer) getPost(c *gin.Context) {
	id, ok := parsePostID(c)
	if !ok {
		return
	}

	post, err := h.app.GetPost(id)
	if err != nil {
		respondWithPostError(c, err, "Unable to retrieve post")
		return
	}

	respondWithPost(c, post)
}

func (h *httpLayer) getPublishedPost(c *gin.Context) {
	identifier := c.Param("identifier")
	id, _ := strconv.ParseUint(identifier, 10, 32)
	post, err := h.app.GetPublishedPost(uint(id), identifier)
	if err != nil {
		respondWithPostError(c, err, "Unable to retrieve post")
		return
	}

	respondWithPost(c, post)
}

func (h *httpLayer) getPosts(c *gin.Context) {
	h.respondWithAllPosts(c, true)
}

func (h *httpLayer) getPublishedPosts(c *gin.Context) {
	h.respondWithAllPosts(c, false)
}

func (h *httpLayer) respondWithAllPosts(c *gin.Context, includeDraftsAndScheduled bool) {
	posts, err := h.app.GetAllPosts(includeDraftsAndScheduled)
	if err != nil {
		respondWithPostError(c, err, "Unable to retrieve posts")
		return
	}

	result := make([]responses.PostResponsePublic, len(*posts))
	for i := range *posts {
		result[i].Publicize(&(*posts)[i])
	}

	c.JSON(http.StatusOK, result)
}

func respondWithPost(c *gin.Context, post *models.PostInternal) {
	resp := responses.PostResponsePublic{}
	resp.Publicize(post)
	c.JSON(http.StatusOK, resp)
}

func respondWithPostError(c *gin.Context, err error, fallbackMessage string) {
	switch {
	case errors.Is(err, app.ErrInvalidPost):
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
	case errors.Is(err, app.ErrPostNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
	default:
		slog.Error(fallbackMessage, "err", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fallbackMessage})
	}
}

func parsePostID(c *gin.Context) (uint, bool) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return 0, false
	}

	return uint(id), true
}

func parsePostRequest(c *gin.Context) (responses.PostRequestPublic, bool) {
	bodyBytes, err := c.GetRawData()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to retrieve request body"})
		return responses.PostRequestPublic{}, false
	}

	body := responses.PostRequestPublic{}
	if err := json.Unmarshal(bodyBytes, &body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unable to parse request body"})
		return responses.PostRequestPublic{}, false
	}

	return body, true
}
