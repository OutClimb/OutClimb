package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type RedirectPublic struct {
	Id       uint   `json:"id"`
	FromPath string `json:"fromPath"`
	ToUrl    string `json:"toUrl"`
	StartsOn int64  `json:"startsOn"`
	StopsOn  int64  `json:"stopsOn"`
}

func (r *RedirectPublic) Publicize(redirect *models.RedirectInternal) {
	r.Id = redirect.ID
	r.FromPath = redirect.FromPath
	r.ToUrl = redirect.ToUrl

	r.StartsOn = 0
	if redirect.StartsOn != nil {
		r.StartsOn = redirect.StartsOn.UnixMilli()
	}

	r.StopsOn = 0
	if redirect.StopsOn != nil {
		r.StopsOn = redirect.StopsOn.UnixMilli()
	}
}
