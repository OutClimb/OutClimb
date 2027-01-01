package store

type PermissionLevel int

const (
	LevelNoAccess PermissionLevel = iota
	LevelRead
	LevelWrite
)

type Permission struct {
	ID     uint            `gorm:"primarykey"`
	RoleId uint            `gorm:"not null"`
	Level  PermissionLevel `gorm:"not null"`
	Entity string          `gorm:"not null"`
}

func (s *storeLayer) CreatePermission(roleId uint, level PermissionLevel, entity string) (*Permission, error) {
	permission := Permission{
		RoleId: roleId,
		Level:  level,
		Entity: entity,
	}

	if result := s.db.Create(&permission); result.Error != nil {
		return &Permission{}, result.Error
	}

	return &permission, nil
}

func (s *storeLayer) DeletePermission(id uint) error {
	if result := s.db.Delete(&Permission{}, id); result.Error != nil {
		return result.Error
	}

	return nil
}

func (s *storeLayer) GetAllPermissions() (*[]Permission, error) {
	permissions := []Permission{}

	if result := s.db.Find(&permissions); result.Error != nil {
		return &[]Permission{}, result.Error
	}

	return &permissions, nil
}

func (s *storeLayer) GetPermission(id uint) (*Permission, error) {
	permission := Permission{}

	if result := s.db.First(&permission, id); result.Error != nil {
		return &Permission{}, result.Error
	}

	return &permission, nil
}

func (s *storeLayer) GetPermissionsWithRole(roleId uint) (*[]Permission, error) {
	permission := []Permission{}

	if result := s.db.Find(&permission, "role_id = ?", roleId); result.Error != nil {
		return &[]Permission{}, result.Error
	}

	return &permission, nil
}

func (s *storeLayer) GetPermissionWithRoleAndAccess(roleId, accessId uint) (*Permission, error) {
	permission := Permission{}

	if result := s.db.First(&permission, "role_id = ? AND access_id = ?", roleId, accessId); result.Error != nil {
		return &Permission{}, result.Error
	}

	return &permission, nil
}

func (s *storeLayer) UpdatePermission(id uint, level PermissionLevel) (*Permission, error) {
	permission, err := s.GetPermission(id)
	if err != nil {
		return nil, err
	}

	permission.Level = level

	if result := s.db.Save(&permission); result.Error != nil {
		return nil, result.Error
	}

	return permission, nil
}
