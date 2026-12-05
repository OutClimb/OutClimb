// Event Calendar Response Tests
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
	"slices"
	"strings"
	"testing"
	"time"
	"unicode/utf8"

	"github.com/OutClimb/OutClimb/internal/app/models"
)

const calendarTestMaxLineOctets = 75

func renderTestCalendar(t *testing.T, events ...*models.EventInternal) string {
	t.Helper()

	feed := &models.EventFeedInternal{Title: "OutClimb Events", Description: "Upcoming events", Events: events}
	domain := testEventsDomain
	generatedAt := time.Date(2026, time.December, 5, 12, 0, 0, 0, time.UTC)

	var calendar EventCalendarPublic
	calendar.Publicize(feed, &domain, generatedAt)

	return calendar.Render()
}

func unfoldCalendarLines(rendered string) []string {
	unfolded := strings.ReplaceAll(rendered, "\r\n ", "")
	return strings.Split(strings.TrimSuffix(unfolded, "\r\n"), "\r\n")
}

func newCalendarTestEvent() *models.EventInternal {
	return &models.EventInternal{
		ID:           42,
		Title:        "Night Climb",
		Slug:         "night-climb",
		StartsAt:     time.Date(2026, time.December, 5, 18, 0, 0, 0, time.FixedZone("CST", -6*60*60)),
		EndsAt:       time.Date(2026, time.December, 5, 20, 0, 0, 0, time.FixedZone("CST", -6*60*60)),
		LocationName: "Gym",
		Address:      "1 Main St",
		City:         "Austin",
		State:        "TX",
		Zip:          "78701",
		Excerpt:      "Climb",
		Tags:         []string{"Bouldering", "Free"},
	}
}

func TestEventCalendarMapsEventToVEvent(t *testing.T) {
	lines := unfoldCalendarLines(renderTestCalendar(t, newCalendarTestEvent()))

	wantLines := []string{
		"BEGIN:VEVENT",
		"UID:event-42@" + testEventsDomain,
		"DTSTAMP:20261205T120000Z",
		"DTSTART:20261206T000000Z",
		"DTEND:20261206T020000Z",
		"SUMMARY:Night Climb",
		"URL:https://" + testEventsDomain + "/night-climb",
		"DESCRIPTION:Climb",
		`LOCATION:Gym\, 1 Main St\, Austin\, TX 78701`,
		"CATEGORIES:Bouldering,Free",
		"END:VEVENT",
	}
	for _, want := range wantLines {
		if !slices.Contains(lines, want) {
			t.Errorf("calendar missing line %q\n%s", want, strings.Join(lines, "\n"))
		}
	}
	if lines[0] != "BEGIN:VCALENDAR" || lines[len(lines)-1] != "END:VCALENDAR" {
		t.Errorf("calendar not wrapped in VCALENDAR: first %q, last %q", lines[0], lines[len(lines)-1])
	}
}

func TestEventCalendarOmitsCityStateZipForCoordinates(t *testing.T) {
	event := newCalendarTestEvent()
	event.Address = " 44.9778 , -93.2650 "

	lines := unfoldCalendarLines(renderTestCalendar(t, event))

	want := `LOCATION:Gym\, 44.9778\,-93.2650`
	if !slices.Contains(lines, want) {
		t.Errorf("calendar missing line %q\n%s", want, strings.Join(lines, "\n"))
	}
}

func TestEventCalendarEscapesText(t *testing.T) {
	event := newCalendarTestEvent()
	event.Title = `Climb; Chalk, Ropes \ More`
	event.Excerpt = "Line one\nLine two"
	event.Tags = []string{"Top, Rope"}

	lines := unfoldCalendarLines(renderTestCalendar(t, event))

	for _, want := range []string{
		`SUMMARY:Climb\; Chalk\, Ropes \\ More`,
		`DESCRIPTION:Line one\nLine two`,
		`CATEGORIES:Top\, Rope`,
	} {
		if !slices.Contains(lines, want) {
			t.Errorf("calendar missing line %q", want)
		}
	}
}

func TestEventCalendarFoldsLongLinesWithoutSplittingCharacters(t *testing.T) {
	event := newCalendarTestEvent()
	event.Excerpt = strings.Repeat("🧗‍♀️ climb ", 20)

	rendered := renderTestCalendar(t, event)

	for _, physicalLine := range strings.Split(rendered, "\r\n") {
		if len(physicalLine) > calendarTestMaxLineOctets {
			t.Errorf("line has %d octets, want at most %d: %q", len(physicalLine), calendarTestMaxLineOctets, physicalLine)
		}
		if !utf8.ValidString(physicalLine) {
			t.Errorf("line splits a character: %q", physicalLine)
		}
	}
	if !slices.Contains(unfoldCalendarLines(rendered), "DESCRIPTION:"+escapeCalendarText(event.Excerpt)) {
		t.Errorf("unfolded description does not match excerpt")
	}
}

func TestEventCalendarOmitsEmptyOptionalFields(t *testing.T) {
	event := &models.EventInternal{ID: 1, Title: "Climb", Slug: "climb"}

	rendered := renderTestCalendar(t, event)

	for _, property := range []string{"DESCRIPTION:", "LOCATION:", "CATEGORIES:"} {
		if strings.Contains(rendered, "\r\n"+property) {
			t.Errorf("calendar has empty %s property", property)
		}
	}
}
