package store

import (
	"gorm.io/gorm"
)

type PostLink struct {
	ID       uint `gorm:"primarykey"`
	PostID   uint
	Position int
	Label    string
	URL      string
}

func replacePostLinks(tx *gorm.DB, postID uint, links []PostLink) error {
	if result := tx.Where("post_id = ?", postID).Delete(&PostLink{}); result.Error != nil {
		return result.Error
	}

	if len(links) == 0 {
		return nil
	}

	linksToCreate := make([]PostLink, len(links))
	for i, link := range links {
		linksToCreate[i] = PostLink{PostID: postID, Position: i, Label: link.Label, URL: link.URL}
	}

	return tx.Create(&linksToCreate).Error
}

func orderPostLinksByPosition(db *gorm.DB) *gorm.DB {
	return db.Order("position")
}
