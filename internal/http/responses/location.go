package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type LocationPublic struct {
	Id                  uint   `json:"id"`
	Name                string `json:"name"`
	MainImageName       string `json:"mainImageName"`
	IndividualImageName string `json:"individualImageName"`
	BackgroundImagePath string `json:"backgroundImagePath"`
	Color               string `json:"color"`
	Address             string `json:"address"`
	City                string `json:"city"`
	State               string `json:"state"`
	Zip                 string `json:"zip"`
	StartTime           string `json:"startTime"`
	EndTime             string `json:"endTime"`
	Description         string `json:"description"`
	Excerpt             string `json:"excerpt"`
	LongDescription     string `json:"longDescription"`
}

func (l *LocationPublic) Publicize(location *models.LocationInternal) {
	l.Id = location.ID
	l.Name = location.Name
	l.MainImageName = location.MainImageName
	l.IndividualImageName = location.IndividualImageName
	l.BackgroundImagePath = location.BackgroundImagePath
	l.Color = location.Color
	l.Address = location.Address
	l.City = location.City
	l.State = location.State
	l.Zip = location.Zip
	l.StartTime = location.StartTime
	l.EndTime = location.EndTime
	l.Description = location.Description
	l.Excerpt = location.Excerpt
	l.LongDescription = location.LongDescription
}
