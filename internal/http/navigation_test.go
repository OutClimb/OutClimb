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
