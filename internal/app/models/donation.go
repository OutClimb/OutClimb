package models

import (
	"time"

	"github.com/OutClimb/OutClimb/internal/store"
)

type DonationInternal struct {
	ID          uint
	AmountCents int64
	Currency    string
	DonorName   string
	DonorEmail  string
	Status      string
	CompletedAt *time.Time
	CreatedAt   time.Time
}

func (d *DonationInternal) Internalize(donation *store.Donation) {
	d.ID = donation.ID
	d.AmountCents = donation.AmountCents
	d.Currency = donation.Currency
	d.DonorName = donation.DonorName
	d.DonorEmail = donation.DonorEmail
	d.Status = donation.Status
	d.CompletedAt = donation.CompletedAt
	d.CreatedAt = donation.CreatedAt
}
