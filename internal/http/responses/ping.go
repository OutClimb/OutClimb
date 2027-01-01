package responses

type ping struct {
	Message string `json:"message"`
}

func Ping() *ping {
	return &ping{
		Message: "pong",
	}
}
