package models

import "github.com/OutClimb/OutClimb/internal/store"

type UserInternal struct {
	Deleted               bool
	Disabled              bool
	Email                 string
	ID                    uint
	Name                  string
	Password              string
	RequirePasswordReset  bool
	Username              string
	Role                  string
	Permissions           map[string]uint
	RequireTwoFactorSetup bool
	TotpEnabled           bool
	TotpLastStep          int64
	EncryptedTotpSecret   string
}

func (u *UserInternal) Internalize(user *store.User, role *store.Role, permissions *[]store.Permission) {
	u.Deleted = user.DeletedAt.Valid
	u.Disabled = user.Disabled
	u.Email = user.Email
	u.ID = user.ID
	u.Name = user.Name
	u.Password = user.Password
	u.RequirePasswordReset = user.RequirePasswordReset
	u.Username = user.Username
	u.Role = role.Name
	u.TotpEnabled = user.TotpEnabled
	u.TotpLastStep = user.TotpLastStep
	if user.TotpSecret != nil {
		u.EncryptedTotpSecret = *user.TotpSecret
	} else {
		u.EncryptedTotpSecret = ""
	}
	u.RequireTwoFactorSetup = role.RequireTwoFactor && !user.TotpEnabled

	permissionMap := map[string]uint{}
	if role.Name == "Owner" {
		for _, entity := range store.Entities {
			permissionMap[entity] = uint(store.LevelWrite)
		}
	} else {
		for _, permission := range *permissions {
			permissionMap[permission.Entity] = uint(permission.Level)
		}
	}
	u.Permissions = permissionMap
}
