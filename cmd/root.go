package cmd

import (
	"log/slog"
	"os"

	"github.com/spf13/cobra"
)

var rootCmd = &cobra.Command{
	Use:   "outclimb",
	Short: "OutClimb's general web service",
}

func Execute() {
	err := rootCmd.Execute()
	if err != nil {
		slog.Error("Exiting due to execution error", "error", err)
		os.Exit(1)
	}
}
