package models

import (
	"time"

	"github.com/OutClimb/OutClimb/internal/store"
)

type FormInternal struct {
	ID                         uint
	Name                       string
	Slug                       string
	OpensOn                    *time.Time
	ClosesOn                   *time.Time
	MaxSubmissions             *uint
	NotOpenMessage             *string
	ClosedMessage              *string
	FilledMessage              *string
	SuccessMessage             *string
	ConfirmationEmailFieldSlug *string
	ConfirmationEmailSlug      *string
	NotificationEmailTo        *string
	NotificationEmailSlug      *string
	Status                     string
	ViewableBy                 []uint
	Fields                     []FormFieldInternal
}

func (f *FormInternal) Internalize(form *store.Form, fields *[]store.FormField) {
	f.ID = form.ID
	f.Name = form.Name
	f.Slug = form.Slug
	f.OpensOn = form.OpensOn
	f.ClosesOn = form.ClosesOn
	f.MaxSubmissions = form.MaxSubmissions
	f.NotOpenMessage = form.NotOpenMessage
	f.ClosedMessage = form.ClosedMessage
	f.FilledMessage = form.FilledMessage
	f.SuccessMessage = form.SuccessMessage
	f.ConfirmationEmailFieldSlug = form.ConfirmationEmailFieldSlug
	f.ConfirmationEmailSlug = form.ConfirmationEmailSlug
	f.NotificationEmailTo = form.NotificationEmailTo
	f.NotificationEmailSlug = form.NotificationEmailSlug

	viewableBy := make([]uint, len(form.ViewableBy))
	for i, u := range form.ViewableBy {
		viewableBy[i] = u.ID
	}
	f.ViewableBy = viewableBy

	fieldList := make([]FormFieldInternal, len(*fields))
	for i, field := range *fields {
		fieldList[i].Internalize(&field)
	}
	f.Fields = fieldList
}
