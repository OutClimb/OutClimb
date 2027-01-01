package store

import (
	"gorm.io/gorm"
)

type EventLink struct {
	ID       uint `gorm:"primarykey"`
	EventID  uint
	Position int
	Label    string
	URL      string
}

func replaceEventLinks(tx *gorm.DB, eventID uint, links []EventLink) error {
	if result := tx.Where("event_id = ?", eventID).Delete(&EventLink{}); result.Error != nil {
		return result.Error
	}

	if len(links) == 0 {
		return nil
	}

	linksToCreate := make([]EventLink, len(links))
	for i, link := range links {
		linksToCreate[i] = EventLink{EventID: eventID, Position: i, Label: link.Label, URL: link.URL}
	}

	return tx.Create(&linksToCreate).Error
}

func orderLinksByPosition(db *gorm.DB) *gorm.DB {
	return db.Order("position")
}
