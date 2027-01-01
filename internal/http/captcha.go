package http

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (h *httpLayer) getCaptcha(c *gin.Context) {
	challenge, err := h.app.CreateCaptchaChallenge()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to create captcha challenge"})
		return
	}

	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, challenge)
}
