package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type FormFieldPublic struct {
	Id         uint    `json:"id"`
	Name       string  `json:"name"`
	Slug       string  `json:"slug"`
	Type       string  `json:"type"`
	Metadata   *string `json:"metadata"`
	Validation *string `json:"validation"`
	Required   bool    `json:"required"`
	Order      uint    `json:"order"`
}

func (f *FormFieldPublic) Publicize(field *models.FormFieldInternal) {
	f.Id = field.ID
	f.Name = field.Name
	f.Slug = field.Slug
	f.Type = field.Type
	f.Metadata = field.Metadata
	f.Validation = field.Validation
	f.Required = field.Required
	f.Order = field.Order
}

type FormFieldDisplay struct {
	Id         uint    `json:"id"`
	Name       string  `json:"name"`
	Slug       string  `json:"slug"`
	Type       string  `json:"type"`
	Metadata   *string `json:"metadata"`
	Validation *string `json:"validation"`
	Required   bool    `json:"required"`
	Order      uint    `json:"order"`
}

func (f *FormFieldDisplay) Publicize(field *models.FormFieldInternal) {
	f.Id = field.ID
	f.Name = field.Name
	f.Slug = field.Slug
	f.Type = field.Type
	f.Metadata = field.Metadata
	f.Validation = field.Validation
	f.Required = field.Required
	f.Order = field.Order
}
