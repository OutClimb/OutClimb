//
// Navigation Routes and Page Injection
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
	"bytes"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"

	"github.com/OutClimb/OutClimb/internal/app"
	"github.com/OutClimb/OutClimb/internal/http/middleware"
	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/gin-gonic/gin"
)

const (
	navigationScriptOpenTag  = `<script id="site-navigation" type="application/json">`
	navigationScriptCloseTag = "</script>\n"
	headCloseTag             = "</head>"
)

func (h *httpLayer) getNavigation(c *gin.Context) {
	navigation, err := h.app.GetNavigation()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to retrieve navigation"})
		return
	}

	navigationPublic := responses.NavigationPublic{}
	navigationPublic.Publicize(navigation)

	c.JSON(http.StatusOK, navigationPublic)
}

func (h *httpLayer) updateNavigation(c *gin.Context) {
	userClaim, _ := c.MustGet("user").(middleware.JwtUserClaim)
	user, err := h.app.GetUser(userClaim.ID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	body := responses.NavigationPublic{}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unable to parse request body"})
		return
	}

	navigation, err := h.app.UpdateNavigation(user, body.Internalize())
	if errors.Is(err, app.ErrInvalidNavigation) {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to update navigation"})
		return
	}

	navigationPublic := responses.NavigationPublic{}
	navigationPublic.Publicize(navigation)

	c.JSON(http.StatusOK, navigationPublic)
}

func (h *httpLayer) addNavigation(indexHTML []byte) []byte {
	navigation, err := h.app.GetNavigation()
	if err != nil {
		slog.Error(
			"Unable to fetch navigation, page will use its default links",
			"layer", "http",
			"entity", "http",
			"error", err,
		)
		return indexHTML
	}

	navigationPublic := responses.NavigationPublic{}
	navigationPublic.Publicize(navigation)

	injectedHTML, err := injectNavigation(indexHTML, navigationPublic)
	if err != nil {
		slog.Error(
			"Unable to render navigation, page will use its default links",
			"layer", "http",
			"entity", "http",
			"error", err,
		)
		return indexHTML
	}

	return injectedHTML
}

func injectNavigation(indexHTML []byte, navigation responses.NavigationPublic) ([]byte, error) {
	// json.Marshal escapes <, > and &, so a label cannot close the script element.
	navigationJSON, err := json.Marshal(navigation)
	if err != nil {
		return nil, err
	}

	script := navigationScriptOpenTag + string(navigationJSON) + navigationScriptCloseTag

	return bytes.Replace(indexHTML, []byte(headCloseTag), []byte(script+headCloseTag), 1), nil
}
