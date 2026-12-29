import { AssessmentCycle, AssessmentCycleStatus } from './AssessmentCycle.model';
import { CompetencyFramework, FrameworkType } from './CompetencyFramework.model';
import { CourseSkill } from './CourseSkill.model';
import { Department } from './Department.model';
import { Employee } from './Employee.model';
import { AssessmentStatus, EmployeeSkillAssessment } from './EmployeeSkillAssessment.model';
import { JobRole } from './JobRole.model';
import { LearningPlan, LearningPlanStatus } from './LearningPlan.model';
import { LearningPlanItem, LearningPlanItemStatus } from './LearningPlanItem.model';
import { Organization, PlanTier } from './Organization.model';
import { RoleSkillRequirement } from './RoleSkillRequirement.model';
import { Skill } from './Skill.model';
import { SkillLevelDefinition } from './SkillLevelDefinition.model';
import { TrainingCourse } from './TrainingCourse.model';
import { User } from './User.model';

// Organization <-> Users / Departments / Employees / JobRoles
Organization.hasMany(User, { foreignKey: 'organization_id', as: 'users' });
User.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });

Organization.hasMany(Department, { foreignKey: 'organization_id', as: 'departments' });
Department.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });
Department.belongsTo(User, { foreignKey: 'manager_user_id', as: 'manager' });

Organization.hasMany(Employee, { foreignKey: 'organization_id', as: 'employees' });
Employee.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });
Employee.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Employee.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });
Department.hasMany(Employee, { foreignKey: 'department_id', as: 'employees' });

// JobRoles (Career Path self-reference) & Employees
JobRole.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });
JobRole.belongsTo(JobRole, { foreignKey: 'next_role_id', as: 'nextRole' });
Employee.belongsTo(JobRole, { foreignKey: 'job_role_id', as: 'jobRole' });
JobRole.hasMany(Employee, { foreignKey: 'job_role_id', as: 'employees' });

// Frameworks <-> Skills <-> SkillLevelDefinitions
CompetencyFramework.hasMany(Skill, { foreignKey: 'framework_id', as: 'skills' });
Skill.belongsTo(CompetencyFramework, { foreignKey: 'framework_id', as: 'framework' });
Skill.hasMany(SkillLevelDefinition, { foreignKey: 'skill_id', as: 'levelDefinitions' });
SkillLevelDefinition.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });

// RoleSkillRequirements
JobRole.hasMany(RoleSkillRequirement, { foreignKey: 'job_role_id', as: 'requirements' });
RoleSkillRequirement.belongsTo(JobRole, { foreignKey: 'job_role_id', as: 'jobRole' });
RoleSkillRequirement.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });
Skill.hasMany(RoleSkillRequirement, { foreignKey: 'skill_id', as: 'roleRequirements' });

// AssessmentCycles & EmployeeSkillAssessments
AssessmentCycle.hasMany(EmployeeSkillAssessment, { foreignKey: 'cycle_id', as: 'assessments' });
EmployeeSkillAssessment.belongsTo(AssessmentCycle, { foreignKey: 'cycle_id', as: 'cycle' });
EmployeeSkillAssessment.belongsTo(Employee, { foreignKey: 'employee_id', as: 'employee' });
Employee.hasMany(EmployeeSkillAssessment, { foreignKey: 'employee_id', as: 'assessments' });
EmployeeSkillAssessment.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });
EmployeeSkillAssessment.belongsTo(User, { foreignKey: 'verified_by_user_id', as: 'verifiedBy' });

// TrainingCourses & CourseSkills
TrainingCourse.hasMany(CourseSkill, { foreignKey: 'course_id', as: 'courseSkills' });
CourseSkill.belongsTo(TrainingCourse, { foreignKey: 'course_id', as: 'course' });
CourseSkill.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });

// LearningPlans & LearningPlanItems
LearningPlan.belongsTo(Employee, { foreignKey: 'employee_id', as: 'employee' });
LearningPlan.belongsTo(JobRole, { foreignKey: 'target_role_id', as: 'targetRole' });
LearningPlan.hasMany(LearningPlanItem, { foreignKey: 'learning_plan_id', as: 'items' });
LearningPlanItem.belongsTo(LearningPlan, { foreignKey: 'learning_plan_id', as: 'learningPlan' });
LearningPlanItem.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });
LearningPlanItem.belongsTo(TrainingCourse, { foreignKey: 'course_id', as: 'course' });

export {
  AssessmentCycle,
  CompetencyFramework,
  CourseSkill,
  Department,
  Employee,
  EmployeeSkillAssessment,
  JobRole,
  LearningPlan,
  LearningPlanItem,
  Organization,
  RoleSkillRequirement,
  Skill,
  SkillLevelDefinition,
  TrainingCourse,
  User,
};

export type {
  AssessmentCycleStatus,
  AssessmentStatus,
  FrameworkType,
  LearningPlanItemStatus,
  LearningPlanStatus,
  PlanTier,
};
