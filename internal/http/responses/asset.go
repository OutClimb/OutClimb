package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type AssetRequestPublic struct {
	FileName    string `json:"fileName"`
	ContentType string `json:"contentType"`
	Data        string `json:"data"`
}

type AssetResponsePublic struct {
	Id       uint   `json:"id"`
	FileName string `json:"fileName"`
}

func (a *AssetResponsePublic) Publicize(asset *models.AssetInternal) {
	a.Id = asset.ID
	a.FileName = asset.FileName
}
