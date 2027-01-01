package models

import (
	"time"

	"github.com/OutClimb/OutClimb/internal/store"
)

type SubmissionInternal struct {
	ID          uint
	FormID      uint
	SubmittedOn time.Time
	Values      []SubmissionValueInternal
}

func (s *SubmissionInternal) Internalize(submission *store.Submission, values *[]store.SubmissionValue, fieldSlugByID map[uint]string) {
	s.ID = submission.ID
	s.FormID = submission.FormID
	s.SubmittedOn = submission.SubmittedOn

	valueList := make([]SubmissionValueInternal, len(*values))
	for i, v := range *values {
		valueList[i].Internalize(&v, fieldSlugByID[v.FormFieldID])
	}
	s.Values = valueList
}
