package models

import (
	"github.com/OutClimb/OutClimb/internal/store"
)

type AssetInternal struct {
	ID       uint
	FileName string
	Key      string
}

func (a *AssetInternal) Internalize(asset *store.Asset) {
	a.ID = asset.ID
	a.FileName = asset.FileName
	a.Key = asset.Key
}
