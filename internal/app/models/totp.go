package models

type TotpSetupInternal struct {
	QRCode string
	Secret string
	URL    string
}
