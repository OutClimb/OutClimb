//
// Event Calendar Response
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

import (
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/OutClimb/OutClimb/internal/app/models"
)

const (
	calendarProductID       = "-//OutClimb//Events//EN"
	calendarLineBreak       = "\r\n"
	calendarMaxLineOctets   = 75
	calendarContinuationTab = " "
	calendarUTCTimeLayout   = "20060102T150405Z"
)

var calendarTextEscaper = strings.NewReplacer(
	`\`, `\\`,
	";", `\;`,
	",", `\,`,
	"\r\n", `\n`,
	"\n", `\n`,
	"\r", `\n`,
)

type EventCalendarPublic struct {
	lines []string
}

// Publicize builds an RFC 5545 calendar from the feed. generatedAt is used
// as each event's DTSTAMP.
func (c *EventCalendarPublic) Publicize(feed *models.EventFeedInternal, eventDomain *string, generatedAt time.Time) {
	c.lines = []string{
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:" + calendarProductID,
		"CALSCALE:GREGORIAN",
		"METHOD:PUBLISH",
		"X-WR-CALNAME:" + escapeCalendarText(feed.Title),
		"X-WR-CALDESC:" + escapeCalendarText(feed.Description),
	}

	for _, event := range feed.Events {
		c.appendEvent(event, *eventDomain, generatedAt)
	}

	c.lines = append(c.lines, "END:VCALENDAR")
}

func (c *EventCalendarPublic) appendEvent(event *models.EventInternal, eventDomain string, generatedAt time.Time) {
	c.lines = append(c.lines,
		"BEGIN:VEVENT",
		"UID:event-"+strconv.FormatUint(uint64(event.ID), 10)+"@"+eventDomain,
		"DTSTAMP:"+formatCalendarTime(generatedAt),
		"DTSTART:"+formatCalendarTime(event.StartsAt),
		"DTEND:"+formatCalendarTime(event.EndsAt),
		"SUMMARY:"+escapeCalendarText(event.Title),
		"URL:https://"+eventDomain+"/"+event.Slug,
	)

	if event.Excerpt != "" {
		c.lines = append(c.lines, "DESCRIPTION:"+escapeCalendarText(event.Excerpt))
	}

	if location := formatEventLocation(event); location != "" {
		c.lines = append(c.lines, "LOCATION:"+escapeCalendarText(location))
	}

	if len(event.Tags) > 0 {
		c.lines = append(c.lines, "CATEGORIES:"+joinCalendarTextList(event.Tags))
	}

	c.lines = append(c.lines, "END:VEVENT")
}

func (c *EventCalendarPublic) Render() string {
	var output strings.Builder
	for _, line := range c.lines {
		output.WriteString(foldCalendarLine(line))
		output.WriteString(calendarLineBreak)
	}

	return output.String()
}

func formatCalendarTime(value time.Time) string {
	return value.UTC().Format(calendarUTCTimeLayout)
}

var coordinatesPattern = regexp.MustCompile(`^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$`)

func parseCoordinates(address string) (string, bool) {
	match := coordinatesPattern.FindStringSubmatch(address)
	if match == nil {
		return "", false
	}

	latitude, longitude := match[1], match[2]
	return latitude + "," + longitude, true
}

func formatEventLocation(event *models.EventInternal) string {
	parts := []string{event.LocationName, event.Address, event.City, strings.TrimSpace(event.State + " " + event.Zip)}
	if coordinates, isCoordinates := parseCoordinates(event.Address); isCoordinates {
		parts = []string{event.LocationName, coordinates}
	}

	nonEmptyParts := make([]string, 0, len(parts))
	for _, part := range parts {
		if part != "" {
			nonEmptyParts = append(nonEmptyParts, part)
		}
	}

	return strings.Join(nonEmptyParts, ", ")
}

func escapeCalendarText(value string) string {
	return calendarTextEscaper.Replace(value)
}

func joinCalendarTextList(values []string) string {
	escapedValues := make([]string, len(values))
	for i, value := range values {
		escapedValues[i] = escapeCalendarText(value)
	}

	return strings.Join(escapedValues, ",")
}

// foldCalendarLine splits a content line into chunks of at most 75 octets,
// never splitting a multi-byte character, per RFC 5545 section 3.1.
func foldCalendarLine(line string) string {
	var folded strings.Builder
	lineOctets := 0

	for _, character := range line {
		characterOctets := utf8.RuneLen(character)
		if lineOctets+characterOctets > calendarMaxLineOctets {
			folded.WriteString(calendarLineBreak + calendarContinuationTab)
			lineOctets = len(calendarContinuationTab)
		}

		folded.WriteRune(character)
		lineOctets += characterOctets
	}

	return folded.String()
}
