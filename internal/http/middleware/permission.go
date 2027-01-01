package middleware

import (
	"net/http"

	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/gin-gonic/gin"
)

func Permission(entity string) gin.HandlerFunc {
	return func(c *gin.Context) {
		userClaim, _ := c.MustGet("user").(JwtUserClaim)

		// Owner always have full permissions
		if userClaim.Role == "Owner" {
			c.Next()
			return
		}

		permission := userClaim.Permissions[entity]
		if c.Request.Method == "GET" && permission < 1 {
			c.JSON(http.StatusUnauthorized, responses.Error("Unauthorized"))
			c.Abort()
			return
		} else if c.Request.Method != "GET" && permission < 2 {
			c.JSON(http.StatusUnauthorized, responses.Error("Unauthorized"))
			c.Abort()
			return
		}

		c.Next()
	}
}
