package models

import "github.com/OutClimb/OutClimb/internal/store"

type SubmissionValueInternal struct {
	ID           uint
	SubmissionID uint
	FormFieldID  uint
	FieldSlug    string
	Value        string
}

func (s *SubmissionValueInternal) Internalize(value *store.SubmissionValue, fieldSlug string) {
	s.ID = value.ID
	s.SubmissionID = value.SubmissionID
	s.FormFieldID = value.FormFieldID
	s.FieldSlug = fieldSlug
	s.Value = value.Value
}
