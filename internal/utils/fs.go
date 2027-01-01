package utils

import "os"

func ReadFile(path *string) (string, error) {
	// Check if file exists
	_, err := os.Stat(*path)
	if err != nil {
		return "", err
	}

	// Get file content
	content, err := os.ReadFile(*path)
	if err != nil {
		return "", err
	}

	return string(content), nil
}
