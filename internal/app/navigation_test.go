//
// Navigation Logic Tests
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
	"testing"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/store"
)

type fakeNavigationStore struct {
	store.StoreLayer
	links []store.NavigationLink
}

func (f *fakeNavigationStore) GetAllNavigationLinks() (*[]store.NavigationLink, error) {
	return &f.links, nil
}

func (f *fakeNavigationStore) ReplaceNavigationLinks(links []store.NavigationLink) error {
	f.links = links
	return nil
}

func TestUpdateNavigationStoresNormalizedLinksInOrder(t *testing.T) {
	fakeStore := &fakeNavigationStore{}
	appUnderTest := &appLayer{store: fakeStore}

	navigation, err := appUnderTest.UpdateNavigation(&models.UserInternal{Username: "editor"}, models.NavigationInternal{
		Header: []models.NavigationLinkInternal{
			{Label: "  About   Us ", URL: " https://example.test/about "},
			{Label: "Blog", URL: "https://example.test/blog"},
		},
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(navigation.Header) != 2 || navigation.Header[0].Label != "About Us" || navigation.Header[0].URL != "https://example.test/about" {
		t.Errorf("unexpected header menu: %+v", navigation.Header)
	}
	if fakeStore.links[1].Position != 1 || fakeStore.links[1].CreatedBy != "editor" {
		t.Errorf("unexpected stored link: %+v", fakeStore.links[1])
	}
}

func TestUpdateNavigationRejectsInvalidLinks(t *testing.T) {
	cases := map[string]models.NavigationLinkInternal{
		"missing label": {Label: " ", URL: "https://example.test"},
		"script URL":    {Label: "Bad", URL: "javascript:alert(1)"},
		"relative URL":  {Label: "Bad", URL: "/about"},
	}

	for name, link := range cases {
		fakeStore := &fakeNavigationStore{links: []store.NavigationLink{{Label: "Existing"}}}
		appUnderTest := &appLayer{store: fakeStore}

		_, err := appUnderTest.UpdateNavigation(&models.UserInternal{}, models.NavigationInternal{
			Social: []models.NavigationLinkInternal{link},
		})

		if !errors.Is(err, ErrInvalidNavigation) {
			t.Errorf("%s: expected ErrInvalidNavigation, got %v", name, err)
		}
		if len(fakeStore.links) != 1 {
			t.Errorf("%s: expected existing links to be kept", name)
		}
	}
}
