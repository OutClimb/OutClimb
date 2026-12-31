//
// Open Graph Page Rendering Tests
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

package http

import (
	"encoding/json"
	"html/template"
	"strings"
	"testing"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/http/responses"
)

const testTemplatePath = "../../web/templates/open_graph_head.html"

const testIndexHTML = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="UTF-8" />
		<title>OutClimb Events</title>
	</head>
	<body><div id="root"></div></body>
</html>`

func loadTestHeadTemplate(t *testing.T) *template.Template {
	t.Helper()

	headTemplate, err := template.ParseFiles(testTemplatePath)
	if err != nil {
		t.Fatalf("unable to parse head template: %v", err)
	}

	return headTemplate
}

func TestInjectOpenGraphMetadataReplacesTitleAndAddsTags(t *testing.T) {
	metadata := openGraphMetadata{
		SiteName:     "OutClimb",
		PageTitle:    "Night Climb — OutClimb - Queer Climbing",
		Title:        "Night Climb",
		Description:  "Climb after dark",
		URL:          "https://events.example.test/night-climb",
		ImageURL:     "https://assets.example.test/poster",
		ImageType:    "image/png",
		ImageAltText: "A climber",
	}

	output, err := injectOpenGraphMetadata([]byte(testIndexHTML), loadTestHeadTemplate(t), metadata)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	html := string(output)

	expectedFragments := []string{
		"<title>Night Climb — OutClimb - Queer Climbing</title>",
		`<meta property="og:title" content="Night Climb" />`,
		`<meta property="og:description" content="Climb after dark" />`,
		`<meta property="og:url" content="https://events.example.test/night-climb" />`,
		`<meta property="og:image" content="https://assets.example.test/poster" />`,
		`<meta property="og:image:type" content="image/png" />`,
		`<meta property="og:image:alt" content="A climber" />`,
		`<meta name="twitter:card" content="summary_large_image" />`,
	}
	for _, fragment := range expectedFragments {
		if !strings.Contains(html, fragment) {
			t.Errorf("expected output to contain %q", fragment)
		}
	}

	if strings.Contains(html, "OutClimb Events</title>") {
		t.Error("expected original title to be removed")
	}
	if strings.Count(html, "<title>") != 1 {
		t.Error("expected exactly one title element")
	}
}

func TestInjectOpenGraphMetadataEscapesEventContent(t *testing.T) {
	metadata := openGraphMetadata{
		PageTitle:   `"><script>alert(1)</script>`,
		Title:       `"><script>alert(1)</script>`,
		Description: `"><script>alert(1)</script>`,
		URL:         "https://events.example.test/x",
	}

	output, err := injectOpenGraphMetadata([]byte(testIndexHTML), loadTestHeadTemplate(t), metadata)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if strings.Contains(string(output), "<script>alert(1)</script>") {
		t.Error("expected event content to be escaped")
	}
}

func TestInjectOpenGraphMetadataOmitsImageTagsWithoutImage(t *testing.T) {
	metadata := openGraphMetadata{
		PageTitle:   "Night Climb",
		Title:       "Night Climb",
		Description: "Climb after dark",
		URL:         "https://events.example.test/night-climb",
	}

	output, err := injectOpenGraphMetadata([]byte(testIndexHTML), loadTestHeadTemplate(t), metadata)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	html := string(output)

	if strings.Contains(html, "og:image") || strings.Contains(html, "twitter:image") {
		t.Error("expected no image tags without a featured image")
	}
	if !strings.Contains(html, `<meta name="twitter:card" content="summary" />`) {
		t.Error("expected summary twitter card without a featured image")
	}
}

func TestIsSingleSegmentSlug(t *testing.T) {
	cases := map[string]bool{
		"":               false,
		"night-climb":    true,
		"tag/bouldering": false,
		"assets/main.js": false,
	}
	for slug, expected := range cases {
		if isSingleSegmentSlug(slug) != expected {
			t.Errorf("isSingleSegmentSlug(%q) expected %v", slug, expected)
		}
	}
}

func TestNewPageOpenGraphMetadata(t *testing.T) {
	tests := []struct {
		name          string
		page          models.PageInternal
		wantPageTitle string
		wantTitle     string
		wantURL       string
	}{
		{
			name:          "falls back to name",
			page:          models.PageInternal{Name: "About Us", Slug: "about-us"},
			wantPageTitle: "About Us — " + pageTitleSuffix,
			wantTitle:     "About Us",
			wantURL:       "https://main.example.test/about-us",
		},
		{
			name:          "uses open graph title override",
			page:          models.PageInternal{Name: "About Us", Slug: "about-us/team", OgTitle: "Meet the Team"},
			wantPageTitle: "About Us — " + pageTitleSuffix,
			wantTitle:     "Meet the Team",
			wantURL:       "https://main.example.test/about-us/team",
		},
		{
			name:          "homepage",
			page:          models.PageInternal{Name: "Home", Slug: ""},
			wantPageTitle: "Home — " + pageTitleSuffix,
			wantTitle:     "Home",
			wantURL:       "https://main.example.test/",
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			metadata := newPageOpenGraphMetadata(&test.page, "main.example.test")

			if metadata.PageTitle != test.wantPageTitle {
				t.Errorf("PageTitle = %q, want %q", metadata.PageTitle, test.wantPageTitle)
			}
			if metadata.Title != test.wantTitle {
				t.Errorf("Title = %q, want %q", metadata.Title, test.wantTitle)
			}
			if metadata.URL != test.wantURL {
				t.Errorf("URL = %q, want %q", metadata.URL, test.wantURL)
			}
		})
	}
}

func TestIsPossiblePageSlug(t *testing.T) {
	cases := map[string]bool{
		"":               true,
		"about-us":       true,
		"about-us/team":  true,
		"assets/main.js": false,
		"favicon.svg":    false,
	}
	for slug, expected := range cases {
		if isPossiblePageSlug(slug) != expected {
			t.Errorf("isPossiblePageSlug(%q) expected %v", slug, expected)
		}
	}
}

func TestAddPageDataEscapesPageContent(t *testing.T) {
	pageData := &responses.PageResponsePublic{
		Name: "</script><script>alert(1)</script>",
		Sections: []responses.PageSectionResponsePublic{{
			Blocks: []responses.PageBlockResponsePublic{{
				Options: json.RawMessage(`{"body":"</script><script>alert(2)</script></head>"}`),
			}},
		}},
	}

	html := string(addPageData([]byte(testIndexHTML), pageData))

	scriptStart := strings.Index(html, pageDataScriptOpenTag)
	if scriptStart == -1 || scriptStart > strings.Index(html, headCloseTag) {
		t.Fatal("expected page data script inside the head")
	}
	if strings.Contains(html, "<script>alert(") {
		t.Error("expected page content to be escaped")
	}
	if strings.Count(html, "</script>") != 1 {
		t.Error("expected only the page data script to be closed")
	}
}
