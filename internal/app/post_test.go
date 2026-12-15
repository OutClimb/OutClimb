// Post Logic Tests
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
	"errors"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/OutClimb/OutClimb/internal/app/models"
	"github.com/OutClimb/OutClimb/internal/store"
)

type fakePostStore struct {
	store.StoreLayer
	allPosts       []store.Post
	publishedPosts []store.Post
	assetURLFor    map[string]string
	knownAssets    map[uint]bool
	savedPost      *store.Post
}

func (f *fakePostStore) GetAsset(id uint) (*store.Asset, error) {
	if !f.knownAssets[id] {
		return &store.Asset{}, store.ErrAssetNotFound
	}

	return &store.Asset{}, nil
}

func (f *fakePostStore) FindAsset(fileName string) (string, error) {
	return f.assetURLFor[fileName], nil
}

func (f *fakePostStore) CreatePost(createdBy, title, slug, authoredBy string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tagNames []string, links []store.PostLink) (*store.Post, error) {
	f.savedPost = &store.Post{Title: title, Slug: slug, PublishedAt: publishedAt}
	return f.savedPost, nil
}

func (f *fakePostStore) UpdatePost(id uint, updatedBy, title, slug, authoredBy string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tagNames []string, links []store.PostLink) (*store.Post, error) {
	f.savedPost = &store.Post{Title: title, Slug: slug, PublishedAt: publishedAt}
	return f.savedPost, nil
}

func (f *fakePostStore) GetAllPosts() (*[]store.Post, error) {
	return &f.allPosts, nil
}

func (f *fakePostStore) GetAllPublishedPosts() (*[]store.Post, error) {
	return &f.publishedPosts, nil
}

func newPostTestStore() *fakePostStore {
	return &fakePostStore{
		knownAssets: map[uint]bool{knownAssetID: true, knownHighResAssetID: true},
		assetURLFor: map[string]string{
			"cover.jpg":    "https://assets.example.test/cover",
			"cover@2x.jpg": "https://assets.example.test/cover-2x",
		},
	}
}

func newStoredPost(id uint, title string) store.Post {
	post := store.Post{Title: title, Slug: strings.ToLower(title), Excerpt: "Excerpt", Body: "Body"}
	post.ID = id
	return post
}

type postInput struct {
	title                string
	slug                 string
	authoredBy           string
	publishedAt          *time.Time
	assetID              *uint
	highResAssetID       *uint
	featuredImageAltText string
	excerpt              string
	body                 string
}

func newValidPostInput() postInput {
	assetID := knownAssetID
	publishedAt := time.Date(2026, time.December, 1, 12, 0, 0, 0, time.UTC)

	return postInput{
		title:                "Trip Report",
		slug:                 "trip-report",
		authoredBy:           "Foo Bar",
		publishedAt:          &publishedAt,
		assetID:              &assetID,
		featuredImageAltText: "Climbers at the crag",
		excerpt:              "We went outside",
		body:                 "It was great",
	}
}

func createPostFromInput(app *appLayer, input postInput) (*models.PostInternal, error) {
	return app.CreatePost(&models.UserInternal{Username: "tester"}, input.title, input.slug, input.authoredBy, input.publishedAt, input.assetID, input.highResAssetID, input.featuredImageAltText, input.excerpt, input.body, nil, nil)
}

func updatePostFromInput(app *appLayer, input postInput) (*models.PostInternal, error) {
	return app.UpdatePost(&models.UserInternal{Username: "tester"}, 1, input.title, input.slug, input.authoredBy, input.publishedAt, input.assetID, input.highResAssetID, input.featuredImageAltText, input.excerpt, input.body, nil, nil)
}

func TestCreateAndUpdatePostValidation(t *testing.T) {
	unknownAssetID := uint(99)
	highResAssetID := knownHighResAssetID

	tests := []struct {
		name    string
		mutate  func(*postInput)
		wantErr error
	}{
		{"valid", func(*postInput) {}, nil},
		{"draft without publish date", func(in *postInput) { in.publishedAt = nil }, nil},
		{"missing title", func(in *postInput) { in.title = "" }, ErrInvalidPost},
		{"missing slug", func(in *postInput) { in.slug = "" }, ErrInvalidPost},
		{"missing excerpt", func(in *postInput) { in.excerpt = "" }, ErrInvalidPost},
		{"missing body", func(in *postInput) { in.body = "" }, ErrInvalidPost},
		{"missing featured image alt text", func(in *postInput) { in.featuredImageAltText = "" }, ErrInvalidPost},
		{"no featured image or alt text", func(in *postInput) { in.assetID = nil; in.featuredImageAltText = "" }, nil},
		{"unknown featured image", func(in *postInput) { in.assetID = &unknownAssetID }, ErrInvalidPost},
		{"high res featured image", func(in *postInput) { in.highResAssetID = &highResAssetID }, nil},
		{"high res without featured image", func(in *postInput) { in.assetID = nil; in.highResAssetID = &highResAssetID }, ErrInvalidPost},
		{"unknown high res featured image", func(in *postInput) { in.highResAssetID = &unknownAssetID }, ErrInvalidPost},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			input := newValidPostInput()
			tt.mutate(&input)

			_, createErr := createPostFromInput(&appLayer{store: newPostTestStore()}, input)
			_, updateErr := updatePostFromInput(&appLayer{store: newPostTestStore()}, input)

			for _, err := range []error{createErr, updateErr} {
				if !errors.Is(err, tt.wantErr) {
					t.Errorf("error = %v, want %v", err, tt.wantErr)
				}
			}
		})
	}
}

func TestCreateAndUpdatePostDoNotSaveInvalidPost(t *testing.T) {
	input := newValidPostInput()
	input.body = ""

	createStore := newPostTestStore()
	_, _ = createPostFromInput(&appLayer{store: createStore}, input)
	updateStore := newPostTestStore()
	_, _ = updatePostFromInput(&appLayer{store: updateStore}, input)

	for _, fake := range []*fakePostStore{createStore, updateStore} {
		if fake.savedPost != nil {
			t.Error("invalid post reached the store")
		}
	}
}

type failingPostAssetStore struct {
	fakePostStore
}

func (f *failingPostAssetStore) GetAsset(id uint) (*store.Asset, error) {
	return &store.Asset{}, errors.New("database down")
}

func TestCreatePostPassesThroughAssetLookupFailure(t *testing.T) {
	_, err := createPostFromInput(&appLayer{store: &failingPostAssetStore{}}, newValidPostInput())

	if err == nil || err.Error() != "database down" {
		t.Errorf("error = %v, want database down", err)
	}
}

type missingPostStore struct {
	store.StoreLayer
}

func (m *missingPostStore) GetPost(id uint) (*store.Post, error) {
	return &store.Post{}, store.ErrPostNotFound
}

func (m *missingPostStore) GetPostWithSlug(slug string) (*store.Post, error) {
	return &store.Post{}, store.ErrPostNotFound
}

func (m *missingPostStore) UpdatePost(id uint, updatedBy, title, slug, authoredBy string, publishedAt *time.Time, featuredImageAssetID, featuredImageHighResAssetID *uint, featuredImageAltText, excerpt, body string, tagNames []string, links []store.PostLink) (*store.Post, error) {
	return &store.Post{}, store.ErrPostNotFound
}

func (m *missingPostStore) DeletePost(id uint) error {
	return store.ErrPostNotFound
}

func TestMissingPostReturnsPostNotFound(t *testing.T) {
	app := &appLayer{store: &missingPostStore{}}
	input := newValidPostInput()
	input.assetID = nil
	input.featuredImageAltText = ""

	_, getErr := app.GetPost(1)
	_, updateErr := updatePostFromInput(app, input)
	deleteErr := app.DeletePost(1)

	for _, err := range []error{getErr, updateErr, deleteErr} {
		if !errors.Is(err, ErrPostNotFound) {
			t.Errorf("error = %v, want ErrPostNotFound", err)
		}
	}
}

func TestGetAllPostsChoosesPublishedOrEverything(t *testing.T) {
	fake := newPostTestStore()
	fake.publishedPosts = []store.Post{newStoredPost(1, "Published")}
	fake.allPosts = []store.Post{newStoredPost(1, "Published"), newStoredPost(2, "Draft")}
	app := &appLayer{store: fake}

	tests := []struct {
		name                      string
		includeDraftsAndScheduled bool
		wantTitles                []string
	}{
		{"published only", false, []string{"Published"}},
		{"including drafts and scheduled", true, []string{"Published", "Draft"}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			posts, err := app.GetAllPosts(tt.includeDraftsAndScheduled)
			if err != nil {
				t.Fatalf("unexpected error %v", err)
			}

			titles := []string{}
			for _, post := range *posts {
				titles = append(titles, post.Title)
			}
			if !slices.Equal(titles, tt.wantTitles) {
				t.Errorf("titles = %q, want %q", titles, tt.wantTitles)
			}
		})
	}
}

func getPostFeed(t *testing.T, posts ...store.Post) *models.PostFeedInternal {
	t.Helper()

	fake := newPostTestStore()
	fake.publishedPosts = posts
	fake.allPosts = append([]store.Post{newStoredPost(99, "Draft")}, posts...)

	feed, err := (&appLayer{store: fake}).GetPostFeed()
	if err != nil {
		t.Fatalf("unexpected error %v", err)
	}

	return feed
}

func TestGetPostFeedListsOnlyPublishedPosts(t *testing.T) {
	feed := getPostFeed(t, newStoredPost(1, "Newer"), newStoredPost(2, "Older"))

	titles := []string{}
	for _, post := range feed.Posts {
		titles = append(titles, post.Title)
	}
	want := []string{"Newer", "Older"}
	if !slices.Equal(titles, want) {
		t.Errorf("titles = %q, want %q", titles, want)
	}
	if feed.Title != postsFeedTitle || feed.Link != postsFeedLink || feed.Description != postsFeedDescription {
		t.Errorf("feed metadata = %q %q %q", feed.Title, feed.Link, feed.Description)
	}
}

func TestGetPostFeedWithNoPostsIsEmptyNotNil(t *testing.T) {
	feed := getPostFeed(t)

	if feed.Posts == nil || len(feed.Posts) != 0 {
		t.Errorf("posts = %v, want empty list", feed.Posts)
	}
}

func TestGetPostFeedIncludesFeaturedImages(t *testing.T) {
	post := newStoredPost(1, "Trip")
	post.FeaturedImage = &store.Asset{FileName: "cover.jpg"}
	post.FeaturedImageHighRes = &store.Asset{FileName: "cover@2x.jpg"}

	feedPost := getPostFeed(t, post).Posts[0]

	if feedPost.FeaturedImageURL != "https://assets.example.test/cover" {
		t.Errorf("image url = %q", feedPost.FeaturedImageURL)
	}
	if feedPost.FeaturedImageType != "image/jpeg" {
		t.Errorf("image type = %q, want image/jpeg", feedPost.FeaturedImageType)
	}
	if feedPost.FeaturedImageHighResURL != "https://assets.example.test/cover-2x" {
		t.Errorf("high res image url = %q", feedPost.FeaturedImageHighResURL)
	}
}

func TestGetPostFeedRendersBodyMarkdownAsHTML(t *testing.T) {
	post := newStoredPost(1, "Trip")
	post.Body = "**Bring** shoes ]]>"

	feedPost := getPostFeed(t, post).Posts[0]

	want := "<p><strong>Bring</strong> shoes ]]&gt;</p>\n"
	if feedPost.BodyHTML != want {
		t.Errorf("body html = %q, want %q", feedPost.BodyHTML, want)
	}
}

type singlePostStore struct {
	store.StoreLayer
	post store.Post
}

func (s *singlePostStore) GetPost(id uint) (*store.Post, error) {
	return &s.post, nil
}

func (s *singlePostStore) GetPostWithSlug(slug string) (*store.Post, error) {
	return &s.post, nil
}

func TestGetPublishedPostHidesDraftsAndScheduledPosts(t *testing.T) {
	past := time.Now().Add(-time.Hour)
	future := time.Now().Add(time.Hour)

	tests := []struct {
		name        string
		publishedAt *time.Time
		wantErr     error
	}{
		{"published", &past, nil},
		{"draft", nil, ErrPostNotFound},
		{"scheduled", &future, ErrPostNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			stored := newStoredPost(1, "Trip")
			stored.PublishedAt = tt.publishedAt
			app := &appLayer{store: &singlePostStore{post: stored}}

			post, err := app.GetPublishedPost(0, "foo")

			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("error = %v, want %v", err, tt.wantErr)
			}
			if tt.wantErr == nil && post.Title != "Trip" {
				t.Errorf("title = %q, want Trip", post.Title)
			}
		})
	}
}

func TestGetPublishedPostReturnsPostNotFoundForMissingPost(t *testing.T) {
	_, err := (&appLayer{store: &missingPostStore{}}).GetPublishedPost(0, "foo")

	if !errors.Is(err, ErrPostNotFound) {
		t.Errorf("error = %v, want ErrPostNotFound", err)
	}
}
