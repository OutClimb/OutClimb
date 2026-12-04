//
// Newsletter Route Tests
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
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/OutClimb/OutClimb/internal/app"
	"github.com/OutClimb/OutClimb/internal/utils"
)

const (
	newsletterTestValidCaptcha  = "valid-captcha"
	newsletterTestRateLimit     = 10
	newsletterTestRateLimitSpan = "1m"
	newsletterTestMaxBodySize   = 1 << 20
	newsletterTestRemoteAddress = "192.0.2.20:4321"
)

type fakeNewsletterApp struct {
	app.AppLayer
	subscribedEmail string
	subscribeCalls  int
}

func (f *fakeNewsletterApp) VerifyCaptcha(encodedPayload string) error {
	if encodedPayload != newsletterTestValidCaptcha {
		return app.ErrInvalidCaptcha
	}

	return nil
}

func (f *fakeNewsletterApp) SubscribeToNewsletter(firstName, lastName, email string) error {
	f.subscribeCalls++
	f.subscribedEmail = email
	return nil
}

func performNewsletterSignup(fake *fakeNewsletterApp, body string) *httptest.ResponseRecorder {
	config := &utils.HttpConfig{
		SubmissionRateLimit:       newsletterTestRateLimit,
		SubmissionRateLimitWindow: newsletterTestRateLimitSpan,
		MaxJsonBodySize:           newsletterTestMaxBodySize,
	}
	handler := New(fake, config, "test").engine

	request := httptest.NewRequest(http.MethodPost, "/api/v1/newsletter", strings.NewReader(body))
	request.RemoteAddr = newsletterTestRemoteAddress
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)

	return recorder
}

func TestNewsletterSignupSubscribesWithValidCaptcha(t *testing.T) {
	fake := &fakeNewsletterApp{}
	body := `{"firstName":"Alex","lastName":"Rivera","email":"alex@example.test","altcha":"` + newsletterTestValidCaptcha + `"}`

	recorder := performNewsletterSignup(fake, body)

	if recorder.Code != http.StatusOK {
		t.Fatalf("got status %d, want %d", recorder.Code, http.StatusOK)
	}
	if fake.subscribedEmail != "alex@example.test" {
		t.Errorf("got subscribed email %q, want %q", fake.subscribedEmail, "alex@example.test")
	}
}

func TestNewsletterSignupRejectsInvalidCaptcha(t *testing.T) {
	fake := &fakeNewsletterApp{}
	body := `{"firstName":"Alex","lastName":"Rivera","email":"alex@example.test","altcha":"bogus"}`

	recorder := performNewsletterSignup(fake, body)

	if recorder.Code != http.StatusForbidden {
		t.Fatalf("got status %d, want %d", recorder.Code, http.StatusForbidden)
	}
	if fake.subscribeCalls != 0 {
		t.Errorf("expected no subscription, got %d", fake.subscribeCalls)
	}
}

func TestNewsletterSignupSilentlyDiscardsHoneypot(t *testing.T) {
	fake := &fakeNewsletterApp{}
	body := `{"firstName":"Alex","lastName":"Rivera","email":"alex@example.test","altcha":"` + newsletterTestValidCaptcha + `","honeypot":"gotcha"}`

	recorder := performNewsletterSignup(fake, body)

	if recorder.Code != http.StatusOK {
		t.Fatalf("got status %d, want %d", recorder.Code, http.StatusOK)
	}
	if fake.subscribeCalls != 0 {
		t.Errorf("expected no subscription, got %d", fake.subscribeCalls)
	}
}
