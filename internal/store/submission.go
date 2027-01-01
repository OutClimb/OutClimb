package store

import "time"

type Submission struct {
	ID          uint `gorm:"primaryKey"`
	FormID      uint
	SubmittedOn time.Time
}

func (s *storeLayer) CountSubmissionsForForm(formId uint) (int64, error) {
	var count int64

	if result := s.db.Model(&Submission{}).Where("form_id = ?", formId).Count(&count); result.Error != nil {
		return 0, result.Error
	}

	return count, nil
}

func (s *storeLayer) CreateSubmission(formId uint) (*Submission, error) {
	submission := Submission{
		FormID:      formId,
		SubmittedOn: time.Now(),
	}

	if result := s.db.Create(&submission); result.Error != nil {
		return &Submission{}, result.Error
	}

	return &submission, nil
}

func (s *storeLayer) DeleteSubmission(id uint) error {
	if result := s.db.Delete(&Submission{}, id); result.Error != nil {
		return result.Error
	}

	return nil
}

func (s *storeLayer) DeleteSubmissionsForForm(formId uint) error {
	if result := s.db.Where("form_id = ?", formId).Delete(&Submission{}); result.Error != nil {
		return result.Error
	}

	return nil
}

func (s *storeLayer) GetAllSubmissions() (*[]Submission, error) {
	submissions := []Submission{}

	if result := s.db.Find(&submissions); result.Error != nil {
		return &[]Submission{}, result.Error
	}

	return &submissions, nil
}

func (s *storeLayer) GetSubmission(id uint) (*Submission, error) {
	submission := Submission{}

	if result := s.db.First(&submission, id); result.Error != nil {
		return &Submission{}, result.Error
	}

	return &submission, nil
}

func (s *storeLayer) GetSubmissionsForForm(formId uint) (*[]Submission, error) {
	submissions := []Submission{}

	if result := s.db.Where("form_id = ?", formId).Find(&submissions); result.Error != nil {
		return &[]Submission{}, result.Error
	}

	return &submissions, nil
}
