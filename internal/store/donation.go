package store

import (
	"time"

	"gorm.io/gorm/clause"
)

type Donation struct {
	ID                      uint   `gorm:"primaryKey"`
	StripeCheckoutSessionId string `gorm:"uniqueIndex;not null;size:255"`
	StripePaymentIntentId   string `gorm:"not null;size:255"`
	AmountCents             int64  `gorm:"not null"`
	Currency                string `gorm:"not null;size:3"`
	DonorName               string `gorm:"not null"`
	DonorEmail              string `gorm:"not null"`
	Status                  string `gorm:"not null;size:32"`
	CompletedAt             *time.Time
	CreatedAt               time.Time
	UpdatedAt               time.Time
}

func (s *storeLayer) GetAllDonations() (*[]Donation, error) {
	donations := []Donation{}

	if result := s.db.Order("created_at DESC").Find(&donations); result.Error != nil {
		return &[]Donation{}, result.Error
	}

	return &donations, nil
}

func (s *storeLayer) UpsertDonationBySessionId(stripeCheckoutSessionId, stripePaymentIntentId string, amountCents int64, currency, donorName, donorEmail, status string, completedAt *time.Time) (*Donation, error) {
	donation := Donation{
		StripeCheckoutSessionId: stripeCheckoutSessionId,
		StripePaymentIntentId:   stripePaymentIntentId,
		AmountCents:             amountCents,
		Currency:                currency,
		DonorName:               donorName,
		DonorEmail:              donorEmail,
		Status:                  status,
		CompletedAt:             completedAt,
	}

	upsert := clause.OnConflict{
		Columns: []clause.Column{{Name: "stripe_checkout_session_id"}},
		DoUpdates: clause.AssignmentColumns([]string{
			"stripe_payment_intent_id",
			"amount_cents",
			"currency",
			"donor_name",
			"donor_email",
			"status",
			"completed_at",
			"updated_at",
		}),
	}

	if result := s.db.Clauses(upsert, clause.Returning{}).Create(&donation); result.Error != nil {
		return nil, result.Error
	}

	return &donation, nil
}
