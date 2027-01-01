package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type SubmissionValuePublic struct {
	FormFieldId uint   `json:"formFieldId"`
	FieldSlug   string `json:"fieldSlug"`
	Value       string `json:"value"`
}

type SubmissionPublic struct {
	Id          uint                    `json:"id"`
	SubmittedOn int64                   `json:"submittedOn"`
	Values      []SubmissionValuePublic `json:"values"`
}

func (s *SubmissionPublic) Publicize(submission *models.SubmissionInternal) {
	s.Id = submission.ID
	s.SubmittedOn = submission.SubmittedOn.UnixMilli()

	s.Values = make([]SubmissionValuePublic, len(submission.Values))
	for i, v := range submission.Values {
		s.Values[i] = SubmissionValuePublic{
			FormFieldId: v.FormFieldID,
			FieldSlug:   v.FieldSlug,
			Value:       v.Value,
		}
	}
}

type SubmissionCreateRequest struct {
	Values   map[string]string `json:"values"`
	Altcha   string            `json:"altcha"`
	Honeypot string            `json:"honeypot"`
}
