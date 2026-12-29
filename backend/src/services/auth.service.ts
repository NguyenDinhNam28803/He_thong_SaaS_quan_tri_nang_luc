import bcrypt from 'bcryptjs';
import { sequelize } from '../config/database';
import { Organization, User } from '../models';
import { AppError } from '../utils/AppError';
import { signAccessToken } from '../utils/jwt';
import { withTenant, withTenantPayload } from '../utils/tenantScope';
import { LoginInput, RegisterOrgInput } from '../validations/auth.validation';

function formatUser(user: User) {
  return {
    id: user.id,
    organizationId: user.organization_id,
    email: user.email,
    role: user.role,
    isActive: user.is_active,
    createdAt: user.created_at,
  };
}

function formatOrganization(org: Organization) {
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    planTier: org.plan_tier,
    isActive: org.is_active,
  };
}

export async function registerOrganization(input: RegisterOrgInput) {
  const { organizationName, slug, planTier, adminEmail, password } = input;

  const existingOrg = await Organization.findOne({ where: { slug } });
  if (existingOrg) {
    throw new AppError(`Mã doanh nghiệp (slug) '${slug}' đã được sử dụng`, 409, 'ORG_SLUG_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const { organization, adminUser } = await sequelize.transaction(async (transaction) => {
    const organization = await Organization.create(
      {
        name: organizationName,
        slug,
        plan_tier: planTier,
        is_active: true,
      },
      { transaction }
    );

    const adminUser = await User.create(
      withTenantPayload(organization.id, {
        email: adminEmail,
        password_hash: passwordHash,
        role: 'ORG_ADMIN' as const,
        is_active: true,
      }),
      { transaction }
    );

    return { organization, adminUser };
  });

  const accessToken = signAccessToken({
    userId: adminUser.id,
    organizationId: organization.id,
    email: adminUser.email,
    role: adminUser.role,
  });

  return {
    accessToken,
    user: formatUser(adminUser),
    organization: formatOrganization(organization),
  };
}

export async function loginUser(input: LoginInput) {
  const { organizationSlug, email, password } = input;

  const organization = await Organization.findOne({ where: { slug: organizationSlug } });
  if (!organization || !organization.is_active) {
    throw new AppError('Thông tin doanh nghiệp hoặc tài khoản không đúng', 401, 'INVALID_CREDENTIALS');
  }

  const user = await User.findOne({
    where: withTenant(organization.id, { email }),
  });
  if (!user || !user.is_active) {
    throw new AppError('Thông tin doanh nghiệp hoặc tài khoản không đúng', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Thông tin doanh nghiệp hoặc tài khoản không đúng', 401, 'INVALID_CREDENTIALS');
  }

  const accessToken = signAccessToken({
    userId: user.id,
    organizationId: organization.id,
    email: user.email,
    role: user.role,
  });

  return {
    accessToken,
    user: formatUser(user),
    organization: formatOrganization(organization),
  };
}

export async function getCurrentSession(tenantId: number, userId: number) {
  const user = await User.findOne({
    where: withTenant(tenantId, { id: userId }),
    include: [{ model: Organization, as: 'organization' }],
  });

  if (!user || !user.organization) {
    throw new AppError('Không tìm thấy phiên người dùng hợp lệ', 404, 'USER_NOT_FOUND');
  }

  return {
    user: formatUser(user),
    organization: formatOrganization(user.organization),
  };
}
