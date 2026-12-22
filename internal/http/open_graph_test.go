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
	"html/template"
	"strings"
	"testing"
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

func TestIsEventSlugCandidate(t *testing.T) {
	cases := map[string]bool{
		"":               false,
		"night-climb":    true,
		"tag/bouldering": false,
		"assets/main.js": false,
	}
	for slug, expected := range cases {
		if isEventSlugCandidate(slug) != expected {
			t.Errorf("isEventSlugCandidate(%q) expected %v", slug, expected)
		}
	}
}
