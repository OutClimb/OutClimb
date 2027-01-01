package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type EmailPublic struct {
	Id       uint   `json:"id"`
	Name     string `json:"name"`
	Slug     string `json:"slug"`
	Subject  string `json:"subject"`
	HtmlBody string `json:"htmlBody"`
	TextBody string `json:"textBody"`
}

func (e *EmailPublic) Publicize(email *models.EmailInternal) {
	e.Id = email.ID
	e.Name = email.Name
	e.Slug = email.Slug
	e.Subject = email.Subject
	e.HtmlBody = email.HtmlBody
	e.TextBody = email.TextBody
}
