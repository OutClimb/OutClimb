package app

import (
	"bytes"

	"github.com/yuin/goldmark"
)

var markdownRenderer = goldmark.New()

func RenderBodyHTML(markdown string) (string, error) {
	var renderedHTML bytes.Buffer
	if err := markdownRenderer.Convert([]byte(markdown), &renderedHTML); err != nil {
		return "", err
	}

	return renderedHTML.String(), nil
}
