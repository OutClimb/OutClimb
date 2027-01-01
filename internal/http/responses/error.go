package responses

type error struct {
	Error *string `json:"error"`
}

func Error(err string) *error {
	return &error{
		Error: &err,
	}
}
