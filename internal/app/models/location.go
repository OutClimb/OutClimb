package models

import (
	"github.com/OutClimb/OutClimb/internal/store"
)

type LocationInternal struct {
	ID                  uint
	Name                string
	MainImageName       string
	IndividualImageName string
	BackgroundImagePath string
	Color               string
	Address             string
	City                string
	State               string
	Zip                 string
	StartTime           string
	EndTime             string
	Description         string
	Excerpt             string
	LongDescription     string
}

func (l *LocationInternal) Internalize(location *store.Location) {
	l.ID = location.ID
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
