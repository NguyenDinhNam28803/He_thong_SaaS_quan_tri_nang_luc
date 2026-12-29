import { Organization, User } from '../../models';

export interface UserDTO {
  id: number;
  organizationId: number;
  email: string;
  role: User['role'];
  isActive: boolean;
  createdAt: Date;
}

export interface OrganizationDTO {
  id: number;
  name: string;
  slug: string;
  planTier: Organization['plan_tier'];
  isActive: boolean;
}

export function toUserDTO(user: User): UserDTO {
  return {
    id: user.id,
    organizationId: user.organization_id,
    email: user.email,
    role: user.role,
    isActive: user.is_active,
    createdAt: user.created_at,
  };
}

export function toOrganizationDTO(org: Organization): OrganizationDTO {
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    planTier: org.plan_tier,
    isActive: org.is_active,
  };
}
