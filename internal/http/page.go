//
// Page Route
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

const pageSlugQueryParameter = "slug"

func (h *httpLayer) createPage(c *gin.Context) {
	userClaim, _ := c.MustGet("user").(middleware.JwtUserClaim)
	user, err := h.app.GetUser(userClaim.ID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	body, ok := parsePageRequest(c)
	if !ok {
		return
	}

	page, err := h.app.CreatePage(user, body.Internalize())
	if err != nil {
		respondWithPageError(c, err, "Unable to create page")
		return
	}

	respondWithPage(c, page)
}

func (h *httpLayer) updatePage(c *gin.Context) {
	userClaim, _ := c.MustGet("user").(middleware.JwtUserClaim)
	user, err := h.app.GetUser(userClaim.ID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id, ok := parsePageID(c)
	if !ok {
		return
	}

	body, ok := parsePageRequest(c)
	if !ok {
		return
	}

	page, err := h.app.UpdatePage(user, id, body.Internalize())
	if err != nil {
		respondWithPageError(c, err, "Unable to update page")
		return
	}

	respondWithPage(c, page)
}

func (h *httpLayer) deletePage(c *gin.Context) {
	id, ok := parsePageID(c)
	if !ok {
		return
	}

	if err := h.app.DeletePage(id); err != nil {
		respondWithPageError(c, err, "Unable to delete page")
		return
	}

	c.JSON(http.StatusOK, gin.H{})
}

func (h *httpLayer) getPage(c *gin.Context) {
	id, ok := parsePageID(c)
	if !ok {
		return
	}

	page, err := h.app.GetPage(id)
	if err != nil {
		respondWithPageError(c, err, "Unable to retrieve page")
		return
	}

	respondWithPage(c, page)
}

func (h *httpLayer) getPages(c *gin.Context) {
	pages, err := h.app.GetAllPages()
	if err != nil {
		respondWithPageError(c, err, "Unable to retrieve pages")
		return
	}

	result := make([]responses.PageSummaryResponsePublic, len(*pages))
	for i := range *pages {
		result[i].Publicize(&(*pages)[i])
	}

	c.JSON(http.StatusOK, result)
}

func (h *httpLayer) getPublishedPage(c *gin.Context) {
	page, err := h.app.GetPublishedPage(c.Query(pageSlugQueryParameter))
	if err != nil {
		respondWithPageError(c, err, "Unable to retrieve page")
		return
	}

	respondWithPage(c, page)
}

func respondWithPage(c *gin.Context, page *models.PageInternal) {
	resp := responses.PageResponsePublic{}
	resp.Publicize(page)
	c.JSON(http.StatusOK, resp)
}

func respondWithPageError(c *gin.Context, err error, fallbackMessage string) {
	switch {
	case errors.Is(err, app.ErrInvalidPage):
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
	case errors.Is(err, app.ErrPageNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "Page not found"})
	default:
		slog.Error(fallbackMessage, "err", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fallbackMessage})
	}
}

func parsePageID(c *gin.Context) (uint, bool) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return 0, false
	}

	return uint(id), true
}

func parsePageRequest(c *gin.Context) (responses.PageRequestPublic, bool) {
	bodyBytes, err := c.GetRawData()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to retrieve request body"})
		return responses.PageRequestPublic{}, false
	}

	body := responses.PageRequestPublic{}
	if err := json.Unmarshal(bodyBytes, &body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unable to parse request body"})
		return responses.PageRequestPublic{}, false
	}

	return body, true
}
