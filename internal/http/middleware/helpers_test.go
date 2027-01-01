package middleware

import (
	"net/http"
	"net/http/httptest"

	"github.com/gin-gonic/gin"
)

const testRemoteAddr = "192.0.2.10:4321"

func init() {
	gin.SetMode(gin.TestMode)
}

func newTestRouter(handlers ...gin.HandlerFunc) *gin.Engine {
	router := gin.New()
	router.Any("/", append(handlers, func(c *gin.Context) { c.Status(http.StatusOK) })...)
	return router
}

func performRequest(router *gin.Engine, method string, configure func(*http.Request)) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, "/", nil)
	request.RemoteAddr = testRemoteAddr
	if configure != nil {
		configure(request)
	}

	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, request)
	return recorder
}
