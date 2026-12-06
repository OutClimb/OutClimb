//
// Post Link Store
// Copyright 2026 OutClimb
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// 	http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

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
