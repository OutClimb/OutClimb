package cmd

import (
	"log/slog"
	"os"

	"github.com/OutClimb/OutClimb/internal/app"
	"github.com/OutClimb/OutClimb/internal/http"
	"github.com/OutClimb/OutClimb/internal/store"
	"github.com/OutClimb/OutClimb/internal/utils"
	"github.com/spf13/cobra"
)

var serviceCmd = &cobra.Command{
	Use:   "service",
	Short: "Runs the OutClimb service",
	Run:   runService,
}

func init() {
	rootCmd.AddCommand(serviceCmd)
}

func runService(cmd *cobra.Command, args []string) {
	env := os.Getenv("OUTCLIMB_ENV")
	if len(env) == 0 {
		env = "local"
	}

	if env == "prod" {
		logger := slog.New(slog.NewJSONHandler(os.Stdout, nil)).With("env", env)
		slog.SetDefault(logger)
	} else {
		logger := slog.New(slog.NewTextHandler(os.Stdout, nil)).With("env", env)
		slog.SetDefault(logger)
	}

	config, err := utils.LoadConfig(env)
	if err != nil {
		slog.Error(
			"Unable to load config",
			"layer", "cmd",
			"entity", "service",
			"error", err,
		)
		os.Exit(1)
	}

	if err := config.Validate(); err != nil {
		slog.Error(
			"Unable to validate config",
			"layer", "cmd",
			"entity", "service",
			"error", err,
		)
		os.Exit(1)
	}

	storeLayer := store.New(&config.Database, &config.Storage)

	storeLayer.Migrate()

	appLayer := app.New(storeLayer, &config.App)
	httpLayer := http.New(appLayer, &config.Http, env)

	httpLayer.Run()
}
