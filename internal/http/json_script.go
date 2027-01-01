package http

import (
	"bytes"
	"encoding/json"
)

const (
	jsonScriptCloseTag = "</script>\n"
	headCloseTag       = "</head>"
)

func injectJSONScript(indexHTML []byte, scriptOpenTag string, value any) ([]byte, error) {
	// json.Marshal escapes <, > and &, so a value cannot close the script element.
	valueJSON, err := json.Marshal(value)
	if err != nil {
		return nil, err
	}

	script := scriptOpenTag + string(valueJSON) + jsonScriptCloseTag

	return bytes.Replace(indexHTML, []byte(headCloseTag), []byte(script+headCloseTag), 1), nil
}
