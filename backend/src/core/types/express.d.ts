export type UserRole = 'ORG_ADMIN' | 'MANAGER' | 'EMPLOYEE';

export interface AuthUserPayload {
  userId: number;
  organizationId: number;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
      tenantId?: number;
    }
  }
}
