package models

import (
	"time"

	"github.com/OutClimb/OutClimb/internal/store"
)

type RedirectInternal struct {
	ID       uint
	FromPath string
	ToUrl    string
	StartsOn *time.Time
	StopsOn  *time.Time
}

func (r *RedirectInternal) Internalize(redirect *store.Redirect) {
	r.ID = redirect.ID
	r.FromPath = redirect.FromPath
	r.ToUrl = redirect.ToUrl
	r.StartsOn = redirect.StartsOn
	r.StopsOn = redirect.StopsOn
}
