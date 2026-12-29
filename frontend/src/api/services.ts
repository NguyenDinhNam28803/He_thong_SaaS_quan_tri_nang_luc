import { apiClient } from './client';

export interface SessionInfo {
  user: {
    id: number;
    organizationId: number;
    email: string;
    role: 'ORG_ADMIN' | 'MANAGER' | 'EMPLOYEE';
  };
  organization: {
    id: number;
    name: string;
    slug: string;
    planTier: string;
  };
}

export interface SkillItem {
  id: number;
  code: string;
  name: string;
  category: string;
  min_level: number;
  max_level: number;
}

export interface EmployeeItem {
  id: number;
  employee_code: string;
  full_name: string;
  availability_percent: number;
  department?: { id: number; name: string } | null;
  jobRole?: { id: number; title: string; level_name: string | null } | null;
}

export interface AssessmentItem {
  id: number;
  employee_id: number;
  skill_id: number;
  self_level: number;
  verified_level: number | null;
  evidence_url: string | null;
  evidence_note: string | null;
  status: 'SELF_RATED' | 'VERIFIED' | 'REJECTED';
  employee?: { id: number; employee_code: string; full_name: string };
  skill?: { id: number; code: string; name: string; min_level: number; max_level: number };
}

export const demoApi = {
  checkHealth: () => apiClient.get('/health').then((r) => r.data),

  login: (payload: { organizationSlug: string; email: string; password: string }) =>
    apiClient.post('/api/v1/auth/login', payload).then((r) => r.data.data),

  registerOrg: (payload: {
    organizationName: string;
    slug: string;
    planTier: string;
    adminEmail: string;
    password: string;
  }) => apiClient.post('/api/v1/auth/register-org', payload).then((r) => r.data.data),

  getMe: (): Promise<SessionInfo> => apiClient.get('/api/v1/auth/me').then((r) => r.data.data),

  getSkills: (): Promise<SkillItem[]> => apiClient.get('/api/v1/skills').then((r) => r.data.data),

  getEmployees: (): Promise<EmployeeItem[]> =>
    apiClient.get('/api/v1/employees').then((r) => r.data.data),

  getAssessments: (): Promise<AssessmentItem[]> =>
    apiClient.get('/api/v1/assessments').then((r) => r.data.data),

  selfRate: (payload: {
    employeeId?: number;
    skillId: number;
    selfLevel: number;
    evidenceUrl?: string;
    evidenceNote?: string;
  }) => apiClient.post('/api/v1/assessments/self-rate', payload).then((r) => r.data.data),

  verifyAssessment: (
    id: number,
    payload: { status: 'VERIFIED' | 'REJECTED'; verifiedLevel?: number }
  ) => apiClient.patch(`/api/v1/assessments/${id}/verify`, payload).then((r) => r.data.data),

  searchStaffing: (payload: {
    requiredSkills: Array<{ skillId: number; minLevel: number }>;
    minAvailability: number;
    includeSelfRated: boolean;
  }) => apiClient.post('/api/v1/staffing/search', payload).then((r) => r.data),

  getCareerGap: (employeeId: number) =>
    apiClient.get(`/api/v1/employees/${employeeId}/career-gap`).then((r) => r.data.data),

  analyzeGapAi: (employeeId: number) =>
    apiClient.post('/api/v1/ai/analyze-gap', { employeeId }).then((r) => r.data.data),

  generateRoadmapAi: (employeeId: number, durationWeeks = 8) =>
    apiClient
      .post('/api/v1/ai/generate-roadmap', { employeeId, durationWeeks })
      .then((r) => r.data.data),

  getLearningPlans: (employeeId?: number) =>
    apiClient
      .get('/api/v1/ai/learning-plans', { params: employeeId ? { employeeId } : {} })
      .then((r) => r.data.data),

  updatePlanItemStatus: (itemId: number, status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED') =>
    apiClient
      .patch(`/api/v1/ai/learning-plans/items/${itemId}/status`, { status })
      .then((r) => r.data.data),

  recommendTeamAi: (payload: {
    projectBrief: string;
    teamSize: number;
    minAvailability: number;
    includeSelfRated: boolean;
  }) => apiClient.post('/api/v1/ai/recommend-team', payload).then((r) => r.data.data),
};
