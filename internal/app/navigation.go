//
// Navigation Logic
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

package app

import (
	"errors"
	"fmt"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/store"
)

const (
	headerMenu  = "header"
	exploreMenu = "explore"
	contactMenu = "contact"
	socialMenu  = "social"
	footerMenu  = "footer"

	maxLinksPerMenu = 20
)

var ErrInvalidNavigation = errors.New("invalid navigation")

func (a *appLayer) GetNavigation() (*models.NavigationInternal, error) {
	links, err := a.store.GetAllNavigationLinks()
	if err != nil {
		return &models.NavigationInternal{}, err
	}

	navigation := models.NavigationInternal{}
	for _, link := range *links {
		internalLink := models.NavigationLinkInternal{Label: link.Label, URL: link.URL}

		switch link.Menu {
		case headerMenu:
			navigation.Header = append(navigation.Header, internalLink)
		case exploreMenu:
			navigation.Explore = append(navigation.Explore, internalLink)
		case contactMenu:
			navigation.Contact = append(navigation.Contact, internalLink)
		case socialMenu:
			navigation.Social = append(navigation.Social, internalLink)
		case footerMenu:
			navigation.Footer = append(navigation.Footer, internalLink)
		}
	}

	return &navigation, nil
}

func (a *appLayer) UpdateNavigation(user *models.UserInternal, navigation models.NavigationInternal) (*models.NavigationInternal, error) {
	menus := []struct {
		name  string
		links []models.NavigationLinkInternal
	}{
		{headerMenu, navigation.Header},
		{exploreMenu, navigation.Explore},
		{contactMenu, navigation.Contact},
		{socialMenu, navigation.Social},
		{footerMenu, navigation.Footer},
	}

	storeLinks := []store.NavigationLink{}
	for _, menu := range menus {
		menuLinks, err := buildStoreNavigationLinks(user.Username, menu.name, menu.links)
		if err != nil {
			return &models.NavigationInternal{}, err
		}
		storeLinks = append(storeLinks, menuLinks...)
	}

	if err := a.store.ReplaceNavigationLinks(storeLinks); err != nil {
		return &models.NavigationInternal{}, err
	}

	return a.GetNavigation()
}

func buildStoreNavigationLinks(createdBy, menu string, links []models.NavigationLinkInternal) ([]store.NavigationLink, error) {
	if len(links) > maxLinksPerMenu {
		return nil, fmt.Errorf("%w: %s menu has more than %d links", ErrInvalidNavigation, menu, maxLinksPerMenu)
	}

	storeLinks := make([]store.NavigationLink, len(links))
	for position, link := range links {
		label, linkURL := normalizeLink(link.Label, link.URL)
		if problem := findLinkProblem(label, linkURL); problem != "" {
			return nil, fmt.Errorf("%w: %s", ErrInvalidNavigation, problem)
		}

		storeLinks[position] = store.NavigationLink{CreatedBy: createdBy, Menu: menu, Position: position, Label: label, URL: linkURL}
	}

	return storeLinks, nil
}
