package models

import "github.com/OutClimb/OutClimb/internal/store"

type EmailInternal struct {
	ID       uint
	Name     string
	Slug     string
	Subject  string
	HtmlBody string
	TextBody string
}

func (e *EmailInternal) Internalize(email *store.Email) {
	e.ID = email.ID
	e.Name = email.Name
	e.Slug = email.Slug
	e.Subject = email.Subject
	e.HtmlBody = email.HtmlBody
	e.TextBody = email.TextBody
}
