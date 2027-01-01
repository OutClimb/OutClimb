package store

import (
	"time"

	"gorm.io/gorm"
)

type Tag struct {
	ID        uint `gorm:"primarykey"`
	CreatedAt time.Time
	Name      string
}

func (s *storeLayer) GetAllTags() (*[]Tag, error) {
	tags := []Tag{}

	if result := s.db.Order("lower(name)").Find(&tags); result.Error != nil {
		return &[]Tag{}, result.Error
	}

	return &tags, nil
}

func findOrCreateTags(tx *gorm.DB, names []string) ([]Tag, error) {
	tags := make([]Tag, 0, len(names))

	for _, name := range names {
		tag := Tag{}
		result := tx.Where("lower(name) = lower(?)", name).Attrs(Tag{Name: name}).FirstOrCreate(&tag)
		if result.Error != nil {
			return nil, result.Error
		}
		tags = append(tags, tag)
	}

	return tags, nil
}

func replaceEventTags(tx *gorm.DB, event *Event, names []string) error {
	tags, err := findOrCreateTags(tx, names)
	if err != nil {
		return err
	}

	return tx.Model(event).Association("Tags").Replace(tags)
}

func replacePostTags(tx *gorm.DB, post *Post, names []string) error {
	tags, err := findOrCreateTags(tx, names)
	if err != nil {
		return err
	}

	return tx.Model(post).Association("Tags").Replace(tags)
}

func orderTagsByName(db *gorm.DB) *gorm.DB {
	return db.Order("lower(name)")
}
