//
// JSON Script Injection
// Copyright 2026 OutClimb
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// 	http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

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
