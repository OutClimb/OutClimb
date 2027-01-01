package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

const wwwPrefix = "www."

func RedirectWwwToApex() gin.HandlerFunc {
	return func(c *gin.Context) {
		apexDomain, isWwwDomain := strings.CutPrefix(c.Request.Host, wwwPrefix)
		if !isWwwDomain {
			c.Next()
			return
		}

		scheme := "http"
		if c.Request.TLS != nil {
			scheme = "https"
		}

		c.Redirect(http.StatusMovedPermanently, scheme+"://"+apexDomain+c.Request.URL.RequestURI())
		c.Abort()
	}
}
