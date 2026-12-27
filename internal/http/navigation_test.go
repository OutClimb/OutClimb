//
// Navigation Page Injection Tests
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
	"strings"
	"testing"

	"github.com/OutClimb/OutClimb/internal/http/responses"
)

func TestInjectNavigationAddsEscapedScriptToHead(t *testing.T) {
	navigation := responses.NavigationPublic{
		Header: []responses.NavigationLinkPublic{{Label: "</script><script>alert(1)</script>", URL: "https://example.test"}},
	}

	output, err := injectNavigation([]byte(testIndexHTML), navigation)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	html := string(output)

	scriptStart := strings.Index(html, navigationScriptOpenTag)
	if scriptStart == -1 || scriptStart > strings.Index(html, headCloseTag) {
		t.Fatal("expected navigation script inside the head")
	}
	if strings.Contains(html, "<script>alert(1)") {
		t.Error("expected link label to be escaped")
	}
	if strings.Count(html, "</script>") != 1 {
		t.Error("expected only the navigation script to be closed")
	}
}
