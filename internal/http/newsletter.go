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
