-- ============================================================================
-- NỀN TẢNG SAAS QUẢN TRỊ MA TRẬN NĂNG LỰC, PHÁT TRIỂN NGHỀ NGHIỆP & ĐIỀU PHỐI
-- NHÂN SỰ TÍCH HỢP AI (CHUẨN SFIA 9)
-- File: init_schema.sql
-- Hệ quản trị: Microsoft SQL Server (MSSQL)
-- Mô hình Multi-tenant: Shared Database, Shared Schema (cô lập qua organization_id)
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- ============================================================================
-- 0. DỌN DẸP BẢNG CŨ (THEO THỨ TỰ NGƯỢC KHÓA NGOẠI) ĐỂ CHẠY SẠCH TỪ ĐẦU
-- ============================================================================
IF OBJECT_ID('dbo.LearningPlanItems', 'U') IS NOT NULL DROP TABLE dbo.LearningPlanItems;
IF OBJECT_ID('dbo.LearningPlans', 'U') IS NOT NULL DROP TABLE dbo.LearningPlans;
IF OBJECT_ID('dbo.CourseSkills', 'U') IS NOT NULL DROP TABLE dbo.CourseSkills;
IF OBJECT_ID('dbo.TrainingCourses', 'U') IS NOT NULL DROP TABLE dbo.TrainingCourses;
IF OBJECT_ID('dbo.EmployeeSkillAssessments', 'U') IS NOT NULL DROP TABLE dbo.EmployeeSkillAssessments;
IF OBJECT_ID('dbo.AssessmentCycles', 'U') IS NOT NULL DROP TABLE dbo.AssessmentCycles;
IF OBJECT_ID('dbo.RoleSkillRequirements', 'U') IS NOT NULL DROP TABLE dbo.RoleSkillRequirements;
IF OBJECT_ID('dbo.SkillLevelDefinitions', 'U') IS NOT NULL DROP TABLE dbo.SkillLevelDefinitions;
IF OBJECT_ID('dbo.Skills', 'U') IS NOT NULL DROP TABLE dbo.Skills;
IF OBJECT_ID('dbo.CompetencyFrameworks', 'U') IS NOT NULL DROP TABLE dbo.CompetencyFrameworks;
IF OBJECT_ID('dbo.Employees', 'U') IS NOT NULL DROP TABLE dbo.Employees;
IF OBJECT_ID('dbo.JobRoles', 'U') IS NOT NULL DROP TABLE dbo.JobRoles;
IF OBJECT_ID('dbo.Departments', 'U') IS NOT NULL DROP TABLE dbo.Departments;
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL DROP TABLE dbo.Users;
IF OBJECT_ID('dbo.Organizations', 'U') IS NOT NULL DROP TABLE dbo.Organizations;
GO

-- ============================================================================
-- CỤM 1: MULTI-TENANT & TỔ CHỨC (4 BẢNG)
-- ============================================================================

-- 1. Organizations: Thông tin doanh nghiệp (Tenant)
CREATE TABLE dbo.Organizations (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    name            NVARCHAR(200)     NOT NULL,
    slug            NVARCHAR(100)     NOT NULL,
    plan_tier       NVARCHAR(30)      NOT NULL CONSTRAINT DF_Organizations_PlanTier DEFAULT ('FREE'),
    is_active       BIT               NOT NULL CONSTRAINT DF_Organizations_IsActive DEFAULT (1),
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_Organizations_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at      DATETIME2         NOT NULL CONSTRAINT DF_Organizations_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT UQ_Organizations_Slug UNIQUE (slug),
    CONSTRAINT CK_Organizations_PlanTier CHECK (plan_tier IN ('FREE', 'PRO', 'ENTERPRISE'))
);
GO

-- 2. Users: Tài khoản đăng nhập gắn chặt organization_id & phân quyền RBAC
CREATE TABLE dbo.Users (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NOT NULL,
    email           NVARCHAR(255)     NOT NULL,
    password_hash   NVARCHAR(255)     NOT NULL,
    role            NVARCHAR(30)      NOT NULL CONSTRAINT DF_Users_Role DEFAULT ('EMPLOYEE'),
    is_active       BIT               NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT (1),
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at      DATETIME2         NOT NULL CONSTRAINT DF_Users_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_Users_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT UQ_Users_Org_Email UNIQUE (organization_id, email),
    CONSTRAINT CK_Users_Role CHECK (role IN ('ORG_ADMIN', 'MANAGER', 'EMPLOYEE'))
);
CREATE INDEX IX_Users_Org_Email ON dbo.Users (organization_id, email);
CREATE INDEX IX_Users_Org_Role  ON dbo.Users (organization_id, role);
GO

-- 3. Departments: Phòng ban trực thuộc doanh nghiệp
CREATE TABLE dbo.Departments (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NOT NULL,
    name            NVARCHAR(150)     NOT NULL,
    description     NVARCHAR(500)     NULL,
    manager_user_id INT               NULL,
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_Departments_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at      DATETIME2         NOT NULL CONSTRAINT DF_Departments_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_Departments_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_Departments_ManagerUser   FOREIGN KEY (manager_user_id) REFERENCES dbo.Users(id),
    CONSTRAINT UQ_Departments_Org_Name UNIQUE (organization_id, name)
);
CREATE INDEX IX_Departments_Org ON dbo.Departments (organization_id);
GO

-- ============================================================================
-- CỤM 3 (MỘT PHẦN): JOB ROLES (TẠO TRƯỚC EMPLOYEES ĐỂ GẮN KHÓA NGOẠI job_role_id)
-- ============================================================================

-- 4. JobRoles: Chức danh mục tiêu, hỗ trợ next_role_id tự tham chiếu tạo Career Path
CREATE TABLE dbo.JobRoles (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NOT NULL,
    title           NVARCHAR(150)     NOT NULL,
    level_name      NVARCHAR(50)      NULL,
    description     NVARCHAR(1000)    NULL,
    next_role_id    INT               NULL,
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_JobRoles_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at      DATETIME2         NOT NULL CONSTRAINT DF_JobRoles_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_JobRoles_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_JobRoles_NextRole      FOREIGN KEY (next_role_id) REFERENCES dbo.JobRoles(id),
    CONSTRAINT UQ_JobRoles_Org_Title UNIQUE (organization_id, title),
    CONSTRAINT CK_JobRoles_NoSelfLoop CHECK (next_role_id IS NULL OR next_role_id <> id)
);
CREATE INDEX IX_JobRoles_Org ON dbo.JobRoles (organization_id, next_role_id);
GO

-- 5. Employees: Hồ sơ nhân sự kèm job_role_id & % availability cho Staffing
CREATE TABLE dbo.Employees (
    id                   INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id      INT               NOT NULL,
    user_id              INT               NULL,
    department_id        INT               NULL,
    job_role_id          INT               NULL,
    employee_code        NVARCHAR(50)      NOT NULL,
    full_name            NVARCHAR(150)     NOT NULL,
    availability_percent TINYINT           NOT NULL CONSTRAINT DF_Employees_Availability DEFAULT (100),
    joined_date          DATE              NULL,
    created_at           DATETIME2         NOT NULL CONSTRAINT DF_Employees_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at           DATETIME2         NOT NULL CONSTRAINT DF_Employees_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_Employees_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_Employees_Users         FOREIGN KEY (user_id) REFERENCES dbo.Users(id),
    CONSTRAINT FK_Employees_Departments   FOREIGN KEY (department_id) REFERENCES dbo.Departments(id),
    CONSTRAINT FK_Employees_JobRoles      FOREIGN KEY (job_role_id) REFERENCES dbo.JobRoles(id),
    CONSTRAINT UQ_Employees_Org_Code UNIQUE (organization_id, employee_code),
    CONSTRAINT CK_Employees_Availability CHECK (availability_percent BETWEEN 0 AND 100)
);
CREATE INDEX IX_Employees_Org_Availability ON dbo.Employees (organization_id, availability_percent);
CREATE INDEX IX_Employees_Org_Dept_Role    ON dbo.Employees (organization_id, department_id, job_role_id);
GO

-- ============================================================================
-- CỤM 2: KHUNG NĂNG LỰC (SFIA 9 & HR FRAMEWORK ENGINE) (3 BẢNG)
-- ============================================================================

-- 6. CompetencyFrameworks: organization_id NULL = khung hệ thống (VD: SFIA 9)
CREATE TABLE dbo.CompetencyFrameworks (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NULL,
    code            NVARCHAR(50)      NOT NULL,
    name            NVARCHAR(200)     NOT NULL,
    version         NVARCHAR(30)      NOT NULL CONSTRAINT DF_Frameworks_Version DEFAULT ('1.0'),
    framework_type  NVARCHAR(30)      NOT NULL CONSTRAINT DF_Frameworks_Type DEFAULT ('SFIA'),
    description     NVARCHAR(1000)    NULL,
    is_system       BIT               NOT NULL CONSTRAINT DF_Frameworks_IsSystem DEFAULT (0),
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_Frameworks_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at      DATETIME2         NOT NULL CONSTRAINT DF_Frameworks_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_CompetencyFrameworks_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT CK_CompetencyFrameworks_Type CHECK (framework_type IN ('SFIA', 'HR_CUSTOM', 'TECHNICAL_CUSTOM'))
);
CREATE INDEX IX_CompetencyFrameworks_Org ON dbo.CompetencyFrameworks (organization_id, is_system);
GO

-- 7. Skills: Danh mục kỹ năng kèm dải bậc hợp lệ (min_level - max_level) theo chuẩn SFIA 9
CREATE TABLE dbo.Skills (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NULL,
    framework_id    INT               NOT NULL,
    code            NVARCHAR(20)      NOT NULL,
    name            NVARCHAR(200)     NOT NULL,
    category        NVARCHAR(150)     NOT NULL,
    subcategory     NVARCHAR(150)     NULL,
    description     NVARCHAR(2000)    NULL,
    min_level       TINYINT           NOT NULL,
    max_level       TINYINT           NOT NULL,
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_Skills_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at      DATETIME2         NOT NULL CONSTRAINT DF_Skills_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_Skills_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_Skills_Frameworks    FOREIGN KEY (framework_id) REFERENCES dbo.CompetencyFrameworks(id),
    CONSTRAINT UQ_Skills_Framework_Code UNIQUE (framework_id, code),
    CONSTRAINT CK_Skills_MinLevel CHECK (min_level BETWEEN 1 AND 7),
    CONSTRAINT CK_Skills_MaxLevel CHECK (max_level BETWEEN 1 AND 7),
    CONSTRAINT CK_Skills_LevelRange CHECK (min_level <= max_level)
);
CREATE INDEX IX_Skills_Org_Framework ON dbo.Skills (organization_id, framework_id, code);
GO

-- 8. SkillLevelDefinitions: Định nghĩa tiêu chí chi tiết cho từng bậc (1-7) của kỹ năng
CREATE TABLE dbo.SkillLevelDefinitions (
    id                   INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    skill_id             INT               NOT NULL,
    [level]              TINYINT           NOT NULL,
    guiding_phrase       NVARCHAR(255)     NOT NULL,
    criteria_description NVARCHAR(2000)    NOT NULL,

    CONSTRAINT FK_SkillLevelDefinitions_Skills FOREIGN KEY (skill_id) REFERENCES dbo.Skills(id),
    CONSTRAINT UQ_SkillLevelDefinitions_Skill_Level UNIQUE (skill_id, [level]),
    CONSTRAINT CK_SkillLevelDefinitions_Level CHECK ([level] BETWEEN 1 AND 7)
);
CREATE INDEX IX_SkillLevelDefinitions_Skill ON dbo.SkillLevelDefinitions (skill_id, [level]);
GO

-- ============================================================================
-- CỤM 3 (TIẾP): YÊU CẦU CHỨC DANH & ĐÁNH GIÁ DỰA TRÊN BẰNG CHỨNG (3 BẢNG)
-- ============================================================================

-- 9. RoleSkillRequirements: Ma trận yêu cầu kỹ năng (N-N) gắn target_level cho từng chức danh
CREATE TABLE dbo.RoleSkillRequirements (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NOT NULL,
    job_role_id     INT               NOT NULL,
    skill_id        INT               NOT NULL,
    target_level    TINYINT           NOT NULL,
    is_mandatory    BIT               NOT NULL CONSTRAINT DF_RoleSkillReq_Mandatory DEFAULT (1),
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_RoleSkillReq_CreatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_RoleSkillReq_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_RoleSkillReq_JobRoles      FOREIGN KEY (job_role_id) REFERENCES dbo.JobRoles(id),
    CONSTRAINT FK_RoleSkillReq_Skills        FOREIGN KEY (skill_id) REFERENCES dbo.Skills(id),
    CONSTRAINT UQ_RoleSkillReq_Role_Skill UNIQUE (job_role_id, skill_id),
    CONSTRAINT CK_RoleSkillReq_TargetLevel CHECK (target_level BETWEEN 1 AND 7)
);
CREATE INDEX IX_RoleSkillReq_Org_Role ON dbo.RoleSkillRequirements (organization_id, job_role_id, skill_id);
GO

-- 10. AssessmentCycles: Chu kỳ đánh giá năng lực định kỳ
CREATE TABLE dbo.AssessmentCycles (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NOT NULL,
    name            NVARCHAR(150)     NOT NULL,
    start_date      DATE              NOT NULL,
    end_date        DATE              NOT NULL,
    status          NVARCHAR(20)      NOT NULL CONSTRAINT DF_AssessmentCycles_Status DEFAULT ('ACTIVE'),
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_AssessmentCycles_CreatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_AssessmentCycles_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT CK_AssessmentCycles_Status CHECK (status IN ('DRAFT', 'ACTIVE', 'CLOSED')),
    CONSTRAINT CK_AssessmentCycles_Dates CHECK (start_date <= end_date)
);
CREATE INDEX IX_AssessmentCycles_Org_Status ON dbo.AssessmentCycles (organization_id, status);
GO

-- 11. EmployeeSkillAssessments: Đánh giá năng lực (self_level -> verified_level) kèm bằng chứng
CREATE TABLE dbo.EmployeeSkillAssessments (
    id                  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id     INT               NOT NULL,
    employee_id         INT               NOT NULL,
    skill_id            INT               NOT NULL,
    cycle_id            INT               NOT NULL,
    self_level          TINYINT           NOT NULL,
    verified_level      TINYINT           NULL,
    evidence_url        NVARCHAR(1000)    NULL,
    evidence_note       NVARCHAR(1000)    NULL,
    status              NVARCHAR(20)      NOT NULL CONSTRAINT DF_Assessments_Status DEFAULT ('SELF_RATED'),
    verified_by_user_id INT               NULL,
    verified_at         DATETIME2         NULL,
    created_at          DATETIME2         NOT NULL CONSTRAINT DF_Assessments_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at          DATETIME2         NOT NULL CONSTRAINT DF_Assessments_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_Assessments_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_Assessments_Employees     FOREIGN KEY (employee_id) REFERENCES dbo.Employees(id),
    CONSTRAINT FK_Assessments_Skills        FOREIGN KEY (skill_id) REFERENCES dbo.Skills(id),
    CONSTRAINT FK_Assessments_Cycles        FOREIGN KEY (cycle_id) REFERENCES dbo.AssessmentCycles(id),
    CONSTRAINT FK_Assessments_VerifiedBy    FOREIGN KEY (verified_by_user_id) REFERENCES dbo.Users(id),
    CONSTRAINT UQ_Assessments_Emp_Skill_Cycle UNIQUE (employee_id, skill_id, cycle_id),
    CONSTRAINT CK_Assessments_SelfLevel     CHECK (self_level BETWEEN 1 AND 7),
    CONSTRAINT CK_Assessments_VerifiedLevel CHECK (verified_level IS NULL OR verified_level BETWEEN 1 AND 7),
    CONSTRAINT CK_Assessments_Status        CHECK (status IN ('SELF_RATED', 'VERIFIED', 'REJECTED'))
);
CREATE INDEX IX_Assessments_Org_Emp_Skill ON dbo.EmployeeSkillAssessments (organization_id, employee_id, skill_id);
CREATE INDEX IX_Assessments_Org_Skill_Ver ON dbo.EmployeeSkillAssessments (organization_id, skill_id, verified_level);
GO

-- ============================================================================
-- CỤM 4: ĐÀO TẠO & KẾT QUẢ AI COPILOT (4 BẢNG)
-- ============================================================================

-- 12. TrainingCourses: Danh mục khóa học nội bộ / bên ngoài của doanh nghiệp
CREATE TABLE dbo.TrainingCourses (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NOT NULL,
    title           NVARCHAR(250)     NOT NULL,
    provider        NVARCHAR(150)     NULL,
    course_url      NVARCHAR(1000)    NULL,
    duration_hours  DECIMAL(5,1)      NULL,
    description     NVARCHAR(1500)    NULL,
    created_at      DATETIME2         NOT NULL CONSTRAINT DF_TrainingCourses_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at      DATETIME2         NOT NULL CONSTRAINT DF_TrainingCourses_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_TrainingCourses_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT CK_TrainingCourses_Duration CHECK (duration_hours IS NULL OR duration_hours > 0)
);
CREATE INDEX IX_TrainingCourses_Org ON dbo.TrainingCourses (organization_id);
GO

-- 13. CourseSkills: Ánh xạ khóa học -> kỹ năng & dải bậc nâng cấp (from_level -> to_level)
CREATE TABLE dbo.CourseSkills (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id INT               NOT NULL,
    course_id       INT               NOT NULL,
    skill_id        INT               NOT NULL,
    from_level      TINYINT           NOT NULL,
    to_level        TINYINT           NOT NULL,

    CONSTRAINT FK_CourseSkills_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_CourseSkills_Courses       FOREIGN KEY (course_id) REFERENCES dbo.TrainingCourses(id),
    CONSTRAINT FK_CourseSkills_Skills        FOREIGN KEY (skill_id) REFERENCES dbo.Skills(id),
    CONSTRAINT UQ_CourseSkills_Course_Skill  UNIQUE (course_id, skill_id),
    CONSTRAINT CK_CourseSkills_FromLevel     CHECK (from_level BETWEEN 1 AND 7),
    CONSTRAINT CK_CourseSkills_ToLevel       CHECK (to_level BETWEEN 1 AND 7),
    CONSTRAINT CK_CourseSkills_Range         CHECK (from_level <= to_level)
);
CREATE INDEX IX_CourseSkills_Org_Skill ON dbo.CourseSkills (organization_id, skill_id, from_level, to_level);
GO

-- 14. LearningPlans: Lộ trình học tập cá nhân (hỗ trợ sinh bởi AI Copilot & lưu DB)
CREATE TABLE dbo.LearningPlans (
    id                  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id     INT               NOT NULL,
    employee_id         INT               NOT NULL,
    target_role_id      INT               NULL,
    title               NVARCHAR(250)     NOT NULL,
    generated_by_ai     BIT               NOT NULL CONSTRAINT DF_LearningPlans_GenAI DEFAULT (1),
    ai_analysis_summary NVARCHAR(MAX)     NULL,
    status              NVARCHAR(20)      NOT NULL CONSTRAINT DF_LearningPlans_Status DEFAULT ('ACTIVE'),
    created_at          DATETIME2         NOT NULL CONSTRAINT DF_LearningPlans_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at          DATETIME2         NOT NULL CONSTRAINT DF_LearningPlans_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_LearningPlans_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_LearningPlans_Employees     FOREIGN KEY (employee_id) REFERENCES dbo.Employees(id),
    CONSTRAINT FK_LearningPlans_TargetRole    FOREIGN KEY (target_role_id) REFERENCES dbo.JobRoles(id),
    CONSTRAINT CK_LearningPlans_Status        CHECK (status IN ('ACTIVE', 'COMPLETED', 'ARCHIVED'))
);
CREATE INDEX IX_LearningPlans_Org_Emp ON dbo.LearningPlans (organization_id, employee_id);
GO

-- 15. LearningPlanItems: Đầu việc học tập / thực chiến cụ thể tạo bằng chứng cho kỳ sau
CREATE TABLE dbo.LearningPlanItems (
    id                 INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    organization_id    INT               NOT NULL,
    learning_plan_id   INT               NOT NULL,
    skill_id           INT               NULL,
    course_id          INT               NULL,
    action_title       NVARCHAR(300)     NOT NULL,
    action_description NVARCHAR(1500)    NULL,
    target_level       TINYINT           NULL,
    status             NVARCHAR(20)      NOT NULL CONSTRAINT DF_LearningPlanItems_Status DEFAULT ('PENDING'),
    due_date           DATE              NULL,
    created_at         DATETIME2         NOT NULL CONSTRAINT DF_LearningPlanItems_CreatedAt DEFAULT (SYSUTCDATETIME()),
    updated_at         DATETIME2         NOT NULL CONSTRAINT DF_LearningPlanItems_UpdatedAt DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT FK_LearningPlanItems_Organizations FOREIGN KEY (organization_id) REFERENCES dbo.Organizations(id),
    CONSTRAINT FK_LearningPlanItems_Plans         FOREIGN KEY (learning_plan_id) REFERENCES dbo.LearningPlans(id),
    CONSTRAINT FK_LearningPlanItems_Skills        FOREIGN KEY (skill_id) REFERENCES dbo.Skills(id),
    CONSTRAINT FK_LearningPlanItems_Courses       FOREIGN KEY (course_id) REFERENCES dbo.TrainingCourses(id),
    CONSTRAINT CK_LearningPlanItems_TargetLevel   CHECK (target_level IS NULL OR target_level BETWEEN 1 AND 7),
    CONSTRAINT CK_LearningPlanItems_Status        CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED'))
);
CREATE INDEX IX_LearningPlanItems_Org_Plan ON dbo.LearningPlanItems (organization_id, learning_plan_id, status);
GO

PRINT N'Khởi tạo Schema SQL Server (15 bảng) thành công!';
GO
