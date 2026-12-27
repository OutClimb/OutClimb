//
// Content App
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
	"fmt"
	"mime"
	"net/url"
	"path"
	"strings"
	"unicode/utf8"

	"github.com/OutClimb/OutClimb/internal/store"
)

const (
	maxTagLength       = 50
	maxLinkLabelLength = 100
	maxLinkURLLength   = 2048
	linkURLScheme      = "https"
	mailURLScheme      = "mailto"
	telURLScheme       = "tel"
)

func collapseWhitespace(text string) string {
	return strings.Join(strings.Fields(text), " ")
}

func normalizeTags(tags []string) []string {
	normalized := make([]string, 0, len(tags))
	seen := map[string]bool{}

	for _, tag := range tags {
		trimmed := collapseWhitespace(tag)
		key := strings.ToLower(trimmed)
		if trimmed == "" || seen[key] {
			continue
		}
		seen[key] = true
		normalized = append(normalized, trimmed)
	}

	return normalized
}

func findTagProblem(tags []string) string {
	for _, tag := range tags {
		if utf8.RuneCountInString(tag) > maxTagLength {
			return fmt.Sprintf("tag %q is longer than %d characters", tag, maxTagLength)
		}
	}

	return ""
}

func normalizeLink(label, linkURL string) (string, string) {
	return collapseWhitespace(label), strings.TrimSpace(linkURL)
}

func findLinkProblem(label, linkURL string) string {
	if label == "" {
		return "link label is required"
	}

	if utf8.RuneCountInString(label) > maxLinkLabelLength {
		return fmt.Sprintf("link label %q is longer than %d characters", label, maxLinkLabelLength)
	}

	if len(linkURL) > maxLinkURLLength {
		return fmt.Sprintf("link URL for %q is longer than %d characters", label, maxLinkURLLength)
	}

	parsedURL, err := url.Parse(linkURL)
	if err != nil || (parsedURL.Scheme == linkURLScheme && parsedURL.Host == "") || (parsedURL.Scheme != linkURLScheme && parsedURL.Scheme != mailURLScheme && parsedURL.Scheme != telURLScheme) {
		return fmt.Sprintf("link URL for %q must be a valid https URL", label)
	}

	return ""
}

func (a *appLayer) findFeaturedImageProblem(featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText string) (string, error) {
	if featuredImageAssetID == nil {
		if featuredImageHighResAssetID != nil {
			return "high resolution featured image requires a featured image", nil
		}
		return "", nil
	}

	if len(featuredImageAltText) == 0 {
		return "featured image alt text is required", nil
	}

	problem, err := a.findMissingAssetProblem(*featuredImageAssetID, "featured image")
	if problem != "" || err != nil {
		return problem, err
	}

	if featuredImageHighResAssetID == nil {
		return "", nil
	}

	return a.findMissingAssetProblem(*featuredImageHighResAssetID, "high resolution featured image")
}

func (a *appLayer) findMissingAssetProblem(assetID uint, field string) (string, error) {
	if _, err := a.store.GetAsset(assetID); err != nil {
		if errors.Is(err, store.ErrAssetNotFound) {
			return field + " does not exist", nil
		}
		return "", err
	}

	return "", nil
}

func (a *appLayer) resolveAssetURLAndType(asset *store.Asset) (string, string, error) {
	if asset == nil {
		return "", "", nil
	}

	assetURL, err := a.store.FindAsset(asset.FileName)
	if err != nil {
		return "", "", err
	}

	return assetURL, mime.TypeByExtension(path.Ext(asset.FileName)), nil
}
