import bcrypt from 'bcryptjs';
import { AppError } from '../../core/errors/AppError';
import { signAccessToken } from '../../core/utils/jwt';
import { OrganizationDTO, toOrganizationDTO, toUserDTO, UserDTO } from './auth.dto';
import { AuthRepository } from './auth.repository';
import { LoginInput, RegisterOrgInput } from './auth.validation';

export interface AuthSessionResult {
  accessToken: string;
  user: UserDTO;
  organization: OrganizationDTO;
}

export class AuthService {
  constructor(private readonly authRepository: AuthRepository) {}

  async registerOrganization(input: RegisterOrgInput): Promise<AuthSessionResult> {
    const existingOrg = await this.authRepository.findOrganizationBySlug(input.slug);
    if (existingOrg) {
      throw new AppError(
        `Mã doanh nghiệp (slug) '${input.slug}' đã được sử dụng`,
        409,
        'ORG_SLUG_EXISTS'
      );
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const { organization, adminUser } = await this.authRepository.createOrganizationWithAdmin({
      organizationName: input.organizationName,
      slug: input.slug,
      planTier: input.planTier,
      adminEmail: input.adminEmail,
      passwordHash,
    });

    const accessToken = signAccessToken({
      userId: adminUser.id,
      organizationId: organization.id,
      email: adminUser.email,
      role: adminUser.role,
    });

    return {
      accessToken,
      user: toUserDTO(adminUser),
      organization: toOrganizationDTO(organization),
    };
  }

  async login(input: LoginInput): Promise<AuthSessionResult> {
    const organization = await this.authRepository.findOrganizationBySlug(input.organizationSlug);
    if (!organization || !organization.is_active) {
      throw new AppError('Thông tin doanh nghiệp hoặc tài khoản không đúng', 401, 'INVALID_CREDENTIALS');
    }

    const user = await this.authRepository.findUserByEmailInTenant(organization.id, input.email);
    if (!user || !user.is_active) {
      throw new AppError('Thông tin doanh nghiệp hoặc tài khoản không đúng', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(input.password, user.password_hash);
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
      user: toUserDTO(user),
      organization: toOrganizationDTO(organization),
    };
  }

  async getCurrentSession(
    organizationId: number,
    userId: number
  ): Promise<{ user: UserDTO; organization: OrganizationDTO }> {
    const user = await this.authRepository.findUserWithOrgById(organizationId, userId);
    if (!user || !user.organization) {
      throw new AppError('Không tìm thấy phiên người dùng hợp lệ', 404, 'USER_NOT_FOUND');
    }

    return {
      user: toUserDTO(user),
      organization: toOrganizationDTO(user.organization),
    };
  }
}
