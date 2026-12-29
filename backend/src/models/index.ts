import { Organization, PlanTier } from './Organization.model';
import { User } from './User.model';

Organization.hasMany(User, {
  foreignKey: 'organization_id',
  as: 'users',
});

User.belongsTo(Organization, {
  foreignKey: 'organization_id',
  as: 'organization',
});

export { Organization, User };
export type { PlanTier };
