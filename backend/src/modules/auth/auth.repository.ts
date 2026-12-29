import { sequelize } from '../../config/database';
import { BaseTenantRepository } from '../../core/repositories/BaseTenantRepository';
import { Organization, PlanTier, User } from '../../models';

export class AuthRepository extends BaseTenantRepository<User> {
  constructor() {
    super(User);
  }

  async findOrganizationBySlug(slug: string): Promise<Organization | null> {
    return Organization.findOne({ where: { slug } });
  }

  async findOrganizationById(id: number): Promise<Organization | null> {
    return Organization.findByPk(id);
  }

  async findUserByEmailInTenant(organizationId: number, email: string): Promise<User | null> {
    return this.findOneByTenant(organizationId, {
      where: { email },
    });
  }

  async findUserWithOrgById(organizationId: number, userId: number): Promise<User | null> {
    return this.findByIdByTenant(organizationId, userId, {
      include: [{ model: Organization, as: 'organization' }],
    });
  }

  /**
   * Đăng ký doanh nghiệp (Tenant) mới và tài khoản ORG_ADMIN đầu tiên trong cùng 1 ACID Transaction.
   */
  async createOrganizationWithAdmin(params: {
    organizationName: string;
    slug: string;
    planTier: PlanTier;
    adminEmail: string;
    passwordHash: string;
  }): Promise<{ organization: Organization; adminUser: User }> {
    return sequelize.transaction(async (transaction) => {
      const organization = await Organization.create(
        {
          name: params.organizationName,
          slug: params.slug,
          plan_tier: params.planTier,
          is_active: true,
        },
        { transaction }
      );

      const adminUser = await this.createForTenant(
        organization.id,
        {
          email: params.adminEmail,
          password_hash: params.passwordHash,
          role: 'ORG_ADMIN',
          is_active: true,
        },
        { transaction }
      );

      return { organization, adminUser };
    });
  }
}
