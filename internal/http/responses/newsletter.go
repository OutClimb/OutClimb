package responses

type NewsletterSignupRequest struct {
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	Email     string `json:"email"`
	Altcha    string `json:"altcha"`
	Honeypot  string `json:"honeypot"`
}
