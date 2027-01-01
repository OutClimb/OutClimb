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
