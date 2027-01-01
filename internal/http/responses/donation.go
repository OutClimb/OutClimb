package responses

import "github.com/OutClimb/OutClimb/internal/app/models"

type DonationCheckoutRequest struct {
	AmountCents int64  `json:"amountCents"`
	Altcha      string `json:"altcha"`
	Honeypot    string `json:"honeypot"`
}

type DonationCheckoutResponse struct {
	Url string `json:"url"`
}

type DonationPublic struct {
	Id          uint   `json:"id"`
	AmountCents int64  `json:"amountCents"`
	Currency    string `json:"currency"`
	DonorName   string `json:"donorName"`
	DonorEmail  string `json:"donorEmail"`
	Status      string `json:"status"`
	CompletedAt *int64 `json:"completedAt,omitempty"`
	CreatedAt   int64  `json:"createdAt"`
}

func (d *DonationPublic) Publicize(donation *models.DonationInternal) {
	d.Id = donation.ID
	d.AmountCents = donation.AmountCents
	d.Currency = donation.Currency
	d.DonorName = donation.DonorName
	d.DonorEmail = donation.DonorEmail
	d.Status = donation.Status
	d.CreatedAt = donation.CreatedAt.UnixMilli()

	if donation.CompletedAt != nil {
		completedAt := donation.CompletedAt.UnixMilli()
		d.CompletedAt = &completedAt
	}
}
