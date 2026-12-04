//
// Newsletter Routes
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

	"github.com/OutClimb/OutClimb/internal/app"
	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/gin-gonic/gin"
)

func (h *httpLayer) createNewsletterSignup(c *gin.Context) {
	bodyBytes, err := c.GetRawData()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to retrieve request body"})
		return
	}

	var body responses.NewsletterSignupRequest
	if err := json.Unmarshal(bodyBytes, &body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unable to parse request body"})
		return
	}

	// Only bots fill in the hidden honeypot field. Pretend it worked so they don't adapt.
	if body.Honeypot != "" {
		slog.Info("Discarding newsletter signup with honeypot filled",
			"layer", "http",
			"entity", "newsletter",
		)
		c.JSON(http.StatusOK, gin.H{})
		return
	}

	if err := h.app.VerifyCaptcha(body.Altcha); err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Captcha verification failed"})
		return
	}

	if err := h.app.SubscribeToNewsletter(body.FirstName, body.LastName, body.Email); err != nil {
		if errors.Is(err, app.ErrMissingField) || errors.Is(err, app.ErrInvalidField) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to subscribe to newsletter"})
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{})
}
