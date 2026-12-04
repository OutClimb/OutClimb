//
// Newsletter Logic Tests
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
	"testing"
)

func TestValidateNewsletterSignup(t *testing.T) {
	tests := []struct {
		name      string
		firstName string
		lastName  string
		email     string
		wantErr   error
	}{
		{"valid", "Alex", "Rivera", "alex@example.test", nil},
		{"missing first name", "", "Rivera", "alex@example.test", ErrMissingField},
		{"missing last name", "Alex", "", "alex@example.test", ErrMissingField},
		{"missing email", "Alex", "Rivera", "", ErrMissingField},
		{"malformed email", "Alex", "Rivera", "not-an-email", ErrInvalidField},
		{"email with display name", "Alex", "Rivera", "Alex <alex@example.test>", ErrInvalidField},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			err := validateNewsletterSignup(test.firstName, test.lastName, test.email)
			if !errors.Is(err, test.wantErr) {
				t.Errorf("got %v, want %v", err, test.wantErr)
			}
		})
	}
}
