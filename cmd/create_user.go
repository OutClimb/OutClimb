package cmd

import (
	"fmt"
	"os"

	"github.com/OutClimb/OutClimb/internal/store"
	"github.com/OutClimb/OutClimb/internal/utils"
	"github.com/spf13/cobra"
	"golang.org/x/crypto/bcrypt"
)

type createUser struct {
	username string
	password string
	name     string
	email    string
	role     string
}

var createUserContext = createUser{}

var createUserCmd = &cobra.Command{
	Use:   "create-user",
	Short: "Creates a user in the database",
	Run:   runCreateUser,
}

func init() {
	rootCmd.AddCommand(createUserCmd)

	createUserCmd.PersistentFlags().StringVarP(&createUserContext.username, "username", "u", "", "The user's username")
	createUserCmd.PersistentFlags().StringVarP(&createUserContext.password, "password", "p", "", "The user's password")
	createUserCmd.PersistentFlags().StringVarP(&createUserContext.name, "name", "n", "", "The name to associate to the user")
	createUserCmd.PersistentFlags().StringVarP(&createUserContext.email, "email", "e", "", "The email to associate to the user")
	createUserCmd.PersistentFlags().StringVarP(&createUserContext.role, "role", "r", "", "The role to assign the the user")

	err := createUserCmd.MarkPersistentFlagRequired("username")
	if err != nil {
		fmt.Printf("There was an issue marking username flag as required")
	}

	err = createUserCmd.MarkPersistentFlagRequired("password")
	if err != nil {
		fmt.Printf("There was an issue marking password flag as required")
	}

	err = createUserCmd.MarkPersistentFlagRequired("name")
	if err != nil {
		fmt.Printf("There was an issue marking name flag as required")
	}

	err = createUserCmd.MarkPersistentFlagRequired("email")
	if err != nil {
		fmt.Printf("There was an issue marking email flag as required")
	}

	err = createUserCmd.MarkPersistentFlagRequired("role")
	if err != nil {
		fmt.Printf("There was an issue marking role flag as required")
	}
}

func runCreateUser(cmd *cobra.Command, args []string) {
	env := os.Getenv("OUTCLIMB_ENV")
	if len(env) == 0 {
		env = "local"
	}

	config, err := utils.LoadConfig(env)
	if err != nil {
		fmt.Println("Error loading config: ", err)
		return
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(createUserContext.password), config.App.PasswordCost)
	if err != nil {
		fmt.Println("Issue generating password")
		return
	}

	storeLayer := store.New(&config.Database, &config.Storage)

	role, err := storeLayer.GetRoleWithName(createUserContext.role)
	if err != nil {
		fmt.Println("Error getting role with name "+createUserContext.role+":", err)
	}

	user, err := storeLayer.CreateUser("system", false, createUserContext.email, createUserContext.name, string(hashedPassword), false, createUserContext.username, role.ID)
	if err != nil {
		fmt.Println("Error creating user: ", err)
		return
	}

	fmt.Println("User created successfully")
	fmt.Println("ID: ", user.ID)
	fmt.Println("Username: ", user.Username)
	fmt.Println("Name: ", user.Name)
	fmt.Println("Email: ", user.Email)
}
