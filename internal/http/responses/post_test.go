// Post Response Tests
// Copyright 2026 OutClimb
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//	http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package responses

import (
	"encoding/xml"
	"strings"
	"testing"
	"time"

	"github.com/OutClimb/OutClimb/internal/app/models"
)

const testBlogDomain = "blog.example.test"

func TestPublicizeMapsPostToRSSItem(t *testing.T) {
	publishedAt := time.Date(2026, time.December, 1, 5, 30, 0, 0, time.UTC)
	post := &models.PostInternal{
		ID:                   4,
		Title:                "Trip Report",
		Slug:                 "trip-report",
		PublishedAt:          &publishedAt,
		Excerpt:              "We went outside",
		BodyHTML:             "<p>Great</p>",
		FeaturedImageURL:     "https://assets.example.test/cover",
		FeaturedImageType:    "image/jpeg",
		FeaturedImageAltText: "Climbers at the crag",
		Tags:                 []string{"Outdoor"},
	}
	feed := &models.PostFeedInternal{Title: "T", Link: "L", Description: "D", Posts: []*models.PostInternal{post}}

	blogDomain := testBlogDomain
	var resp PostFeedPublic
	resp.Publicize(feed, &blogDomain)
	output, err := xml.Marshal(resp)
	if err != nil {
		t.Fatalf("unexpected error %v", err)
	}
	got := string(output)

	wantFragments := []string{
		"<link>https://blog.example.test/trip-report</link>",
		"<pubDate>Mon, 30 Nov 2026 23:30:00 -0600</pubDate>",
		`<guid isPermaLink="false">post-4</guid>`,
		"<![CDATA[<p>Great</p>]]>",
		`url="https://assets.example.test/cover"`,
		"<category>Outdoor</category>",
	}
	for _, fragment := range wantFragments {
		if !strings.Contains(got, fragment) {
			t.Errorf("feed missing %q in %s", fragment, got)
		}
	}
}
