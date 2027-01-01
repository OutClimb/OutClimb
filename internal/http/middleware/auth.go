package middleware

import (
	"net/http"
	"strings"

	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/OutClimb/OutClimb/internal/utils"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

const JwtVersion = "4"

type JwtUserClaim struct {
	ID                    uint            `json:"id"`
	Username              string          `json:"un"`
	Name                  string          `json:"n"`
	Email                 string          `json:"e"`
	RequirePasswordReset  bool            `json:"pr"`
	RequireTwoFactorSetup bool            `json:"tf"`
	Role                  string          `json:"r"`
	Permissions           map[string]uint `json:"p"`
}

type JwtClaims struct {
	jwt.RegisteredClaims
	User JwtUserClaim `json:"usr"`
}

func OptionalAuth(config *utils.HttpConfig) gin.HandlerFunc {
	return func(c *gin.Context) {
		authorization := c.GetHeader("Authorization")
		if authorization == "" || !strings.HasPrefix(authorization, "Bearer ") {
			c.Next()
			return
		}

		token, err := jwt.ParseWithClaims(authorization[7:], &JwtClaims{}, func(token *jwt.Token) (interface{}, error) {
			return []byte(config.Jwt.Secret), nil
		})

		if err == nil && token.Valid {
			if claims, ok := token.Claims.(*JwtClaims); ok && claims.Issuer == config.Jwt.Issuer+"-"+JwtVersion && !claims.User.RequirePasswordReset && !claims.User.RequireTwoFactorSetup {
				c.Set("user", claims.User)
			}
		}

		c.Next()
	}
}

func Auth(config *utils.HttpConfig, resetAllowed, twoFactorSetupAllowed bool) gin.HandlerFunc {
	return func(c *gin.Context) {
		authorization := c.GetHeader("Authorization")
		if authorization == "" {
			c.JSON(http.StatusBadRequest, responses.Error("Authorization header required"))
			c.Abort()
			return
		}

		if !strings.HasPrefix(authorization, "Bearer ") {
			c.JSON(http.StatusBadRequest, responses.Error("Bearer scheme required"))
			c.Abort()
			return
		}

		token, err := jwt.ParseWithClaims(authorization[7:], &JwtClaims{}, func(token *jwt.Token) (interface{}, error) {
			return []byte(config.Jwt.Secret), nil
		})

		if err != nil || !token.Valid {
			c.JSON(http.StatusUnauthorized, responses.Error("Invalid token"))
			c.Abort()
		} else if claims, ok := token.Claims.(*JwtClaims); !ok {
			c.JSON(http.StatusUnauthorized, responses.Error("Invalid token"))
			c.Abort()
		} else if claims.Issuer != config.Jwt.Issuer+"-"+JwtVersion || (claims.User.RequirePasswordReset && !resetAllowed) || (claims.User.RequireTwoFactorSetup && !twoFactorSetupAllowed) {
			c.JSON(http.StatusUnauthorized, responses.Error("Unauthorized"))
			c.Abort()
		} else {
			c.Set("user", claims.User)
			c.Next()
		}
	}
}
