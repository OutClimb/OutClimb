package http

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/OutClimb/OutClimb/internal/http/middleware"
	"github.com/OutClimb/OutClimb/internal/http/responses"
	"github.com/gin-gonic/gin"
)

func (h *httpLayer) createLocation(c *gin.Context) {
	userClaim, _ := c.MustGet("user").(middleware.JwtUserClaim)
	user, err := h.app.GetUser(userClaim.ID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Get the body data
	bodyAsByteArray, err := c.GetRawData()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to retrieve request body"})
		return
	}

	// Parse the body data
	body := responses.LocationPublic{}
	err = json.Unmarshal(bodyAsByteArray, &body)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unable to parse request body"})
		return
	}

	if location, err := h.app.CreateLocation(user, body.Name, body.MainImageName, body.IndividualImageName, body.BackgroundImagePath, body.Color, body.Address, body.City, body.State, body.Zip, body.StartTime, body.EndTime, body.Description, body.Excerpt, body.LongDescription); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to create location"})
	} else {
		locationPublic := responses.LocationPublic{}
		locationPublic.Publicize(location)

		c.JSON(http.StatusOK, locationPublic)
	}
}

func (h *httpLayer) deleteLocation(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	err = h.app.DeleteLocation(uint(id))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Location not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{})
}

func (h *httpLayer) getLocation(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	internalLocation, error := h.app.GetLocation(uint(id))
	if error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Location not found"})
		return
	}

	location := responses.LocationPublic{}
	location.Publicize(internalLocation)

	c.JSON(http.StatusOK, location)
}

func (h *httpLayer) getLocations(c *gin.Context) {
	if internalLocations, err := h.app.GetAllLocations(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to retrieve locations"})
	} else {
		locations := make([]responses.LocationPublic, len(*internalLocations))
		for i, location := range *internalLocations {
			locations[i].Publicize(&location)
		}

		c.JSON(http.StatusOK, locations)
	}
}

func (h *httpLayer) updateLocation(c *gin.Context) {
	userClaim, _ := c.MustGet("user").(middleware.JwtUserClaim)
	user, err := h.app.GetUser(userClaim.ID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Get the id from the URL
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	// Get the body data
	bodyAsByteArray, err := c.GetRawData()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to retrieve request body"})
		return
	}

	// Parse the body data
	body := responses.LocationPublic{}
	err = json.Unmarshal(bodyAsByteArray, &body)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Unable to parse request body"})
		return
	}

	if location, err := h.app.UpdateLocation(user, uint(id), body.Name, body.MainImageName, body.IndividualImageName, body.BackgroundImagePath, body.Color, body.Address, body.City, body.State, body.Zip, body.StartTime, body.EndTime, body.Description, body.Excerpt, body.LongDescription); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Unable to update location"})
	} else {
		locationPublic := responses.LocationPublic{}
		locationPublic.Publicize(location)

		c.JSON(http.StatusOK, locationPublic)
	}
}
