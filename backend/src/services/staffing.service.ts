import { Op, QueryTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { Department, Employee, EmployeeSkillAssessment, JobRole, Skill } from '../models';
import { withTenant } from '../utils/tenantScope';
import { StaffingSearchInput } from '../validations/staffing.validation';

export interface RequiredSkillCriterion {
  skillId: number;
  minLevel: number;
}

export interface MatchedCandidateSkill {
  skillId: number;
  skillCode: string;
  skillName: string;
  requiredLevel: number;
  actualLevel: number;
  status: string;
}

export interface StaffingCandidateResult {
  employeeId: number;
  employeeCode: string;
  fullName: string;
  availabilityPercent: number;
  department: { id: number; name: string } | null;
  jobRole: { id: number; title: string; levelName: string | null } | null;
  matchedSkillsCount: number;
  totalRequiredSkills: number;
  matchScore: number;
  matchedSkills: MatchedCandidateSkill[];
}

/**
 * Chuẩn hóa danh sách yêu cầu kỹ năng (gộp trùng skillId bằng cách giữ minLevel cao nhất).
 */
export function normalizeSkillCriteria(criteria: RequiredSkillCriterion[]): RequiredSkillCriterion[] {
  const map = new Map<number, number>();
  for (const item of criteria) {
    const prev = map.get(item.skillId) ?? 0;
    if (item.minLevel > prev) {
      map.set(item.skillId, item.minLevel);
    }
  }
  return Array.from(map.entries()).map(([skillId, minLevel]) => ({ skillId, minLevel }));
}

/**
 * Tính điểm phù hợp (matchScore 0..100) kết hợp mức độ đáp ứng bậc kỹ năng, số lượng kỹ năng khớp và % availability.
 */
export function computeCandidateMatchScore(params: {
  matchedCount: number;
  requiredCount: number;
  surplusLevels: number;
  availabilityPercent: number;
}): number {
  if (params.requiredCount <= 0) return 100;
  const coverageRatio = params.matchedCount / params.requiredCount;
  const baseCoverageScore = coverageRatio * 75;
  const availabilityScore = (Math.min(100, Math.max(0, params.availabilityPercent)) / 100) * 15;
  const surplusBonus = Math.min(10, params.surplusLevels * 3);
  return Math.round(Math.min(100, baseCoverageScore + availabilityScore + surplusBonus));
}

/**
 * Truy vấn SQL nâng cao — RELATIONAL DIVISION trên SQL Server:
 * Tìm các nhân sự trong Tenant đạt ĐỒNG THỜI tất cả N kỹ năng yêu cầu (HAVING COUNT(DISTINCT esa.skill_id) = @requiredCount)
 * với bậc đánh giá mới nhất >= minLevel và còn đủ % availability.
 */
export async function searchStaffingByRelationalDivision(
  tenantId: number,
  input: StaffingSearchInput
) {
  const normalizedCriteria = normalizeSkillCriteria(input.requiredSkills);
  const requiredCount = normalizedCriteria.length;
  const page = input.page ?? 1;
  const limit = input.limit ?? 10;
  const offset = (page - 1) * limit;

  // Xây dựng mệnh đề điều kiện động an toàn bằng bind parameters cho từng cặp (skill_id, min_level)
  const replacements: Record<string, unknown> = {
    tenantId,
    minAvailability: input.minAvailability ?? 20,
    requiredCount,
    offset,
    limit,
  };

  const skillConditions = normalizedCriteria.map((criterion, index) => {
    const skillKey = `skillId_${index}`;
    const levelKey = `minLevel_${index}`;
    replacements[skillKey] = criterion.skillId;
    replacements[levelKey] = criterion.minLevel;

    const effectiveLevelExpr = input.includeSelfRated
      ? 'COALESCE(la.verified_level, la.self_level)'
      : 'la.verified_level';
    const statusFilter = input.includeSelfRated
      ? "la.status IN ('VERIFIED', 'SELF_RATED')"
      : "la.status = 'VERIFIED'";

    return `(la.skill_id = :${skillKey} AND ${statusFilter} AND ${effectiveLevelExpr} >= :${levelKey})`;
  });

  let extraEmployeeFilters = '';
  if (input.departmentId) {
    extraEmployeeFilters += ' AND e.department_id = :departmentId';
    replacements.departmentId = input.departmentId;
  }
  if (input.jobRoleId) {
    extraEmployeeFilters += ' AND e.job_role_id = :jobRoleId';
    replacements.jobRoleId = input.jobRoleId;
  }

  // CTE LatestAssessments lấy bản đánh giá mới nhất cho mỗi (employee_id, skill_id) trong Tenant,
  // sau đó thực hiện phép chia quan hệ (Relational Division): GROUP BY e.id HAVING COUNT(DISTINCT la.skill_id) = :requiredCount
  const relationalDivisionSql = `
    WITH LatestAssessments AS (
      SELECT
        esa.employee_id,
        esa.skill_id,
        esa.self_level,
        esa.verified_level,
        esa.status,
        ROW_NUMBER() OVER (
          PARTITION BY esa.employee_id, esa.skill_id
          ORDER BY esa.updated_at DESC, esa.id DESC
        ) AS rn
      FROM dbo.EmployeeSkillAssessments esa
      WHERE esa.organization_id = :tenantId
    ),
    QualifiedEmployees AS (
      SELECT
        e.id AS employee_id,
        e.availability_percent,
        COUNT(DISTINCT la.skill_id) AS matched_skills_count
      FROM dbo.Employees e
      INNER JOIN LatestAssessments la
        ON la.employee_id = e.id AND la.rn = 1
      WHERE e.organization_id = :tenantId
        AND e.availability_percent >= :minAvailability
        ${extraEmployeeFilters}
        AND (${skillConditions.join(' OR ')})
      GROUP BY e.id, e.availability_percent
      HAVING COUNT(DISTINCT la.skill_id) = :requiredCount
    )
    SELECT
      qe.employee_id AS employeeId,
      COUNT(*) OVER() AS totalMatched
    FROM QualifiedEmployees qe
    ORDER BY qe.availability_percent DESC, qe.employee_id ASC
    OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY;
  `;

  const matchedRows = await sequelize.query<{ employeeId: number; totalMatched: number }>(
    relationalDivisionSql,
    {
      replacements,
      type: QueryTypes.SELECT,
    }
  );

  const total = matchedRows.length > 0 ? Number(matchedRows[0].totalMatched) : 0;
  const employeeIds = matchedRows.map((row) => row.employeeId);

  if (employeeIds.length === 0) {
    return {
      candidates: [] as StaffingCandidateResult[],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
      criteriaCount: requiredCount,
    };
  }

  const candidates = await enrichCandidatesWithSkills(
    tenantId,
    employeeIds,
    normalizedCriteria,
    Boolean(input.includeSelfRated)
  );

  return {
    candidates,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    criteriaCount: requiredCount,
  };
}

/**
 * Tìm ứng viên linh hoạt cho AI Staffing: ưu tiên ứng viên khớp đủ (Relational Division),
 * đồng thời lấy thêm các ứng viên khớp một phần (>= 1 kỹ năng) và còn đủ % availability để ghép đội hình bổ trợ nhau.
 */
export async function findFlexibleCandidatesForAiTeam(params: {
  tenantId: number;
  requiredSkills: RequiredSkillCriterion[];
  minAvailability: number;
  includeSelfRated?: boolean;
}): Promise<StaffingCandidateResult[]> {
  const normalized = normalizeSkillCriteria(params.requiredSkills);
  if (normalized.length === 0) return [];

  const employees = await Employee.findAll({
    where: withTenant(params.tenantId, {
      availability_percent: { [Op.gte]: params.minAvailability },
    }),
    attributes: ['id'],
  });

  if (employees.length === 0) return [];

  const enriched = await enrichCandidatesWithSkills(
    params.tenantId,
    employees.map((e) => e.id),
    normalized,
    params.includeSelfRated ?? true
  );

  return enriched
    .filter((c) => c.matchedSkillsCount > 0)
    .sort((a, b) => b.matchScore - a.matchScore || b.availabilityPercent - a.availabilityPercent);
}

async function enrichCandidatesWithSkills(
  tenantId: number,
  employeeIds: number[],
  criteria: RequiredSkillCriterion[],
  includeSelfRated: boolean
): Promise<StaffingCandidateResult[]> {
  const skillIds = criteria.map((c) => c.skillId);
  const criteriaMap = new Map(criteria.map((c) => [c.skillId, c.minLevel]));

  const [employees, assessments] = await Promise.all([
    Employee.findAll({
      where: withTenant(tenantId, { id: { [Op.in]: employeeIds } }),
      include: [
        { model: Department, as: 'department', attributes: ['id', 'name'] },
        { model: JobRole, as: 'jobRole', attributes: ['id', 'title', 'level_name'] },
      ],
    }),
    EmployeeSkillAssessment.findAll({
      where: withTenant(tenantId, {
        employee_id: { [Op.in]: employeeIds },
        skill_id: { [Op.in]: skillIds },
      }),
      include: [{ model: Skill, as: 'skill', attributes: ['id', 'code', 'name'] }],
      order: [['updated_at', 'DESC']],
    }),
  ]);

  const latestByEmpSkill = new Map<string, EmployeeSkillAssessment>();
  for (const item of assessments) {
    const key = `${item.employee_id}:${item.skill_id}`;
    if (!latestByEmpSkill.has(key)) {
      latestByEmpSkill.set(key, item);
    }
  }

  const empMap = new Map(employees.map((e) => [e.id, e]));

  const results: StaffingCandidateResult[] = [];
  for (const empId of employeeIds) {
    const emp = empMap.get(empId);
    if (!emp) continue;

    const matchedSkills: MatchedCandidateSkill[] = [];
    let surplusLevels = 0;

    for (const criterion of criteria) {
      const assessment = latestByEmpSkill.get(`${emp.id}:${criterion.skillId}`);
      if (!assessment) continue;

      const isAllowedStatus = includeSelfRated
        ? assessment.status === 'VERIFIED' || assessment.status === 'SELF_RATED'
        : assessment.status === 'VERIFIED';
      if (!isAllowedStatus) continue;

      const actualLevel = includeSelfRated
        ? assessment.verified_level ?? assessment.self_level
        : assessment.verified_level ?? 0;

      if (actualLevel >= criterion.minLevel) {
        surplusLevels += actualLevel - criterion.minLevel;
        matchedSkills.push({
          skillId: criterion.skillId,
          skillCode: assessment.skill?.code ?? '',
          skillName: assessment.skill?.name ?? '',
          requiredLevel: criterion.minLevel,
          actualLevel,
          status: assessment.status,
        });
      }
    }

    const requiredLevelMapSize = criteriaMap.size;
    const matchScore = computeCandidateMatchScore({
      matchedCount: matchedSkills.length,
      requiredCount: requiredLevelMapSize,
      surplusLevels,
      availabilityPercent: emp.availability_percent,
    });

    results.push({
      employeeId: emp.id,
      employeeCode: emp.employee_code,
      fullName: emp.full_name,
      availabilityPercent: emp.availability_percent,
      department: emp.department ? { id: emp.department.id, name: emp.department.name } : null,
      jobRole: emp.jobRole
        ? {
            id: emp.jobRole.id,
            title: emp.jobRole.title,
            levelName: emp.jobRole.level_name,
          }
        : null,
      matchedSkillsCount: matchedSkills.length,
      totalRequiredSkills: requiredLevelMapSize,
      matchScore,
      matchedSkills,
    });
  }

  return results;
}
