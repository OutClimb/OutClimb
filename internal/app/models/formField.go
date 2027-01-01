package models

import "github.com/OutClimb/OutClimb/internal/store"

type FormFieldInternal struct {
	ID         uint
	FormID     uint
	Name       string
	Slug       string
	Type       string
	Metadata   *string
	Validation *string
	Required   bool
	Order      uint
}

func (f *FormFieldInternal) Internalize(field *store.FormField) {
	f.ID = field.ID
	f.FormID = field.FormID
	f.Name = field.Name
	f.Slug = field.Slug
	f.Type = field.Type
	f.Metadata = field.Metadata
	f.Validation = field.Validation
	f.Required = field.Required
	f.Order = field.Order
}
