package http

import (
	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/gin-gonic/gin"
)

func (h *httpLayer) getPing(c *gin.Context) {
	c.JSON(200, responses.Ping())
}
