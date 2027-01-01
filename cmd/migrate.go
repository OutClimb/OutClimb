package cmd

import (
	"log"
	"os"

	"github.com/OutClimb/OutClimb/internal/store"
	"github.com/OutClimb/OutClimb/internal/utils"
	"github.com/spf13/cobra"
)

var migrateCmd = &cobra.Command{
	Use:   "migrate",
	Short: "Runs the database migration",
	Run:   runMigrate,
}

func init() {
	rootCmd.AddCommand(migrateCmd)
}

func runMigrate(cmd *cobra.Command, args []string) {
	env := os.Getenv("OUTCLIMB_ENV")
	if len(env) == 0 {
		env = "local"
	}

	config, err := utils.LoadConfig(env)
	if err != nil {
		log.Fatal("Error while loading config: " + err.Error())
		return
	}

	if err := config.Validate(); err != nil {
		log.Fatal("Error while validating config: " + err.Error())
		return
	}

	storeLayer := store.New(&config.Database, &config.Storage)
	storeLayer.Migrate()
}
