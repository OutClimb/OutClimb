package store

type Role struct {
	StandardAudit
	Name             string `gorm:"uniqueIndex;not null;size:255"`
	Order            uint   `gorm:"not null;default:0"`
	RequireTwoFactor bool   `gorm:"not null;default:false"`
}

func (s *storeLayer) CreateRole(createdBy, name string, order uint, requireTwoFactor bool) (*Role, error) {
	role := Role{
		Name:             name,
		Order:            order,
		RequireTwoFactor: requireTwoFactor,
	}
	role.CreatedBy = createdBy
	role.UpdatedBy = createdBy

	if result := s.db.Create(&role); result.Error != nil {
		return &Role{}, result.Error
	}

	return &role, nil
}

func (s *storeLayer) DeleteRole(id uint) error {
	if result := s.db.Delete(&Role{}, id); result.Error != nil {
		return result.Error
	}

	return nil
}

func (s *storeLayer) GetAllRoles() (*[]Role, error) {
	roles := []Role{}

	if result := s.db.Find(&roles); result.Error != nil {
		return &[]Role{}, result.Error
	}

	return &roles, nil
}

func (s *storeLayer) GetRole(id uint) (*Role, error) {
	role := Role{}

	if result := s.db.First(&role, id); result.Error != nil {
		return &Role{}, result.Error
	}

	return &role, nil
}

func (s *storeLayer) GetRoleWithName(name string) (*Role, error) {
	role := Role{}

	if result := s.db.First(&role, "name = ?", name); result.Error != nil {
		return &Role{}, result.Error
	}

	return &role, nil
}

func (s *storeLayer) UpdateRole(id uint, updatedBy, name string, order uint, requireTwoFactor bool) (*Role, error) {
	role, err := s.GetRole(id)
	if err != nil {
		return nil, err
	}

	role.UpdatedBy = updatedBy
	role.Name = name
	role.Order = order
	role.RequireTwoFactor = requireTwoFactor

	if result := s.db.Save(&role); result.Error != nil {
		return nil, result.Error
	}

	return role, nil
}
