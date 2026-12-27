//
// Navigation Response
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

package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type NavigationPublic struct {
	Header  []NavigationLinkPublic `json:"header"`
	Explore []NavigationLinkPublic `json:"explore"`
	Contact []NavigationLinkPublic `json:"contact"`
	Social  []NavigationLinkPublic `json:"social"`
	Footer  []NavigationLinkPublic `json:"footer"`
}

type NavigationLinkPublic struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

func (n *NavigationPublic) Publicize(navigation *models.NavigationInternal) {
	n.Header = publicizeNavigationLinks(navigation.Header)
	n.Explore = publicizeNavigationLinks(navigation.Explore)
	n.Contact = publicizeNavigationLinks(navigation.Contact)
	n.Social = publicizeNavigationLinks(navigation.Social)
	n.Footer = publicizeNavigationLinks(navigation.Footer)
}

func (n *NavigationPublic) Internalize() models.NavigationInternal {
	return models.NavigationInternal{
		Header:  internalizeNavigationLinks(n.Header),
		Explore: internalizeNavigationLinks(n.Explore),
		Contact: internalizeNavigationLinks(n.Contact),
		Social:  internalizeNavigationLinks(n.Social),
		Footer:  internalizeNavigationLinks(n.Footer),
	}
}

func publicizeNavigationLinks(links []models.NavigationLinkInternal) []NavigationLinkPublic {
	publicLinks := make([]NavigationLinkPublic, len(links))
	for i, link := range links {
		publicLinks[i] = NavigationLinkPublic{Label: link.Label, URL: link.URL}
	}

	return publicLinks
}

func internalizeNavigationLinks(links []NavigationLinkPublic) []models.NavigationLinkInternal {
	internalLinks := make([]models.NavigationLinkInternal, len(links))
	for i, link := range links {
		internalLinks[i] = models.NavigationLinkInternal{Label: link.Label, URL: link.URL}
	}

	return internalLinks
}
