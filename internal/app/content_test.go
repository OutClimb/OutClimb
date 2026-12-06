// Content Logic Tests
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

package app

import (
	"slices"
	"strings"
	"testing"
)

func TestNormalizeTagsTrimsCollapsesAndDeduplicates(t *testing.T) {
	tags := []string{"  Bouldering ", "rope   climbing", "", "   ", "bouldering", "Free"}

	got := normalizeTags(tags)

	want := []string{"Bouldering", "rope climbing", "Free"}
	if !slices.Equal(got, want) {
		t.Errorf("tags = %q, want %q", got, want)
	}
}

func TestFindTagProblem(t *testing.T) {
	tests := []struct {
		name        string
		tags        []string
		wantProblem bool
	}{
		{"no tags", nil, false},
		{"at max length", []string{strings.Repeat("a", maxTagLength)}, false},
		{"multibyte at max length", []string{strings.Repeat("é", maxTagLength)}, false},
		{"over max length", []string{"ok", strings.Repeat("a", maxTagLength+1)}, true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			problem := findTagProblem(tt.tags)
			if (problem != "") != tt.wantProblem {
				t.Errorf("problem = %q, want problem %v", problem, tt.wantProblem)
			}
		})
	}
}

func TestNormalizeLinkCollapsesLabelAndTrimsURL(t *testing.T) {
	label, linkURL := normalizeLink("  Register   now ", " https://forms.example.test/register ")

	if label != "Register now" {
		t.Errorf("label = %q, want %q", label, "Register now")
	}
	if linkURL != "https://forms.example.test/register" {
		t.Errorf("url = %q, want %q", linkURL, "https://forms.example.test/register")
	}
}

func TestFindLinkProblem(t *testing.T) {
	tests := []struct {
		name        string
		label       string
		linkURL     string
		wantProblem bool
	}{
		{"valid", "Register", "https://example.test/register", false},
		{"missing label", "", "https://example.test", true},
		{"overlong label", strings.Repeat("a", maxLinkLabelLength+1), "https://example.test", true},
		{"missing URL", "Register", "", true},
		{"plain http", "Register", "http://example.test", true},
		{"javascript scheme", "Register", "javascript:alert(1)", true},
		{"relative path", "Register", "/register", true},
		{"no host", "Register", "https:///register", true},
		{"overlong URL", "Register", "https://example.test/" + strings.Repeat("a", maxLinkURLLength), true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			problem := findLinkProblem(tt.label, tt.linkURL)
			if (problem != "") != tt.wantProblem {
				t.Errorf("problem = %q, want problem %v", problem, tt.wantProblem)
			}
		})
	}
}
