package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type TotpSetupPublic struct {
	QRCode string `json:"qrCode"`
	Secret string `json:"secret"`
	URL    string `json:"url"`
}

func (t *TotpSetupPublic) Publicize(setup *models.TotpSetupInternal) {
	t.QRCode = setup.QRCode
	t.Secret = setup.Secret
	t.URL = setup.URL
}
