-- ============================================================================
-- File: seed_sfia9.sql
-- Dữ liệu mẫu MVP:
--   - 2 Doanh nghiệp (Tenant): TechNova Solutions & VietCloud Outsourcing
--   - Tài khoản mẫu (Mật khẩu chung: Password@123)
--   - Khung hệ thống SFIA 9 (26 kỹ năng chuẩn kèm dải bậc hợp lệ) + Khung HR mẫu
--   - 4 Chức danh mục tiêu theo chuỗi Career Path + RoleSkillRequirements
--   - Khóa học nội bộ + Chu kỳ đánh giá + Dữ liệu đánh giá mẫu
-- ============================================================================

SET NOCOUNT ON;
GO

-- ============================================================================
-- 1. SEED 2 DOANH NGHIỆP MẪU (MULTI-TENANT)
-- ============================================================================
INSERT INTO dbo.Organizations (name, slug, plan_tier, is_active)
VALUES
    (N'TechNova Solutions',     'technova',  'PRO',        1),
    (N'VietCloud Outsourcing',  'vietcloud', 'ENTERPRISE', 1);

DECLARE @Org1Id INT = (SELECT id FROM dbo.Organizations WHERE slug = 'technova');
DECLARE @Org2Id INT = (SELECT id FROM dbo.Organizations WHERE slug = 'vietcloud');

-- ============================================================================
-- 2. SEED USERS MẪU (Mật khẩu: Password@123 - bcrypt hash 10 rounds)
-- ============================================================================
DECLARE @DefaultHash NVARCHAR(255) = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

INSERT INTO dbo.Users (organization_id, email, password_hash, role, is_active)
VALUES
    -- Tenant 1: TechNova Solutions
    (@Org1Id, 'admin@technova.vn',    @DefaultHash, 'ORG_ADMIN', 1),
    (@Org1Id, 'manager@technova.vn',  @DefaultHash, 'MANAGER',   1),
    (@Org1Id, 'an.nguyen@technova.vn',@DefaultHash, 'EMPLOYEE',  1),
    (@Org1Id, 'binh.tran@technova.vn',@DefaultHash, 'EMPLOYEE',  1),
    -- Tenant 2: VietCloud Outsourcing
    (@Org2Id, 'admin@vietcloud.vn',   @DefaultHash, 'ORG_ADMIN', 1),
    (@Org2Id, 'manager@vietcloud.vn', @DefaultHash, 'MANAGER',   1),
    (@Org2Id, 'cuong.le@vietcloud.vn',@DefaultHash, 'EMPLOYEE',  1);

DECLARE @Org1ManagerUserId INT = (SELECT id FROM dbo.Users WHERE organization_id = @Org1Id AND email = 'manager@technova.vn');
DECLARE @Org1Emp1UserId    INT = (SELECT id FROM dbo.Users WHERE organization_id = @Org1Id AND email = 'an.nguyen@technova.vn');
DECLARE @Org1Emp2UserId    INT = (SELECT id FROM dbo.Users WHERE organization_id = @Org1Id AND email = 'binh.tran@technova.vn');
DECLARE @Org2ManagerUserId INT = (SELECT id FROM dbo.Users WHERE organization_id = @Org2Id AND email = 'manager@vietcloud.vn');
DECLARE @Org2Emp1UserId    INT = (SELECT id FROM dbo.Users WHERE organization_id = @Org2Id AND email = 'cuong.le@vietcloud.vn');

-- ============================================================================
-- 3. SEED PHÒNG BAN (DEPARTMENTS)
-- ============================================================================
INSERT INTO dbo.Departments (organization_id, name, description, manager_user_id)
VALUES
    (@Org1Id, N'Backend Engineering',   N'Phát triển hệ thống lõi & API', @Org1ManagerUserId),
    (@Org1Id, N'Data & AI Platform',    N'Phân tích dữ liệu & tích hợp AI', @Org1ManagerUserId),
    (@Org2Id, N'Cloud Delivery Center', N'Triển khai dự án Outsourcing Cloud', @Org2ManagerUserId);

DECLARE @Org1DeptBe INT = (SELECT id FROM dbo.Departments WHERE organization_id = @Org1Id AND name = N'Backend Engineering');
DECLARE @Org2DeptCl INT = (SELECT id FROM dbo.Departments WHERE organization_id = @Org2Id AND name = N'Cloud Delivery Center');

-- ============================================================================
-- 4. SEED KHUNG NĂNG LỰC HỆ THỐNG SFIA 9 & KHUNG HR TÙY BIẾN
-- ============================================================================
INSERT INTO dbo.CompetencyFrameworks (organization_id, code, name, version, framework_type, description, is_system)
VALUES
    (NULL,    'SFIA-9',        N'SFIA 9 Global Skills Framework',       '9.0', 'SFIA',      N'Khung kỹ năng số chuẩn quốc tế SFIA phiên bản 9 (7 cấp độ trách nhiệm)', 1),
    (@Org1Id, 'TN-HR-CORE',    N'TechNova Core HR & Leadership Skills', '1.0', 'HR_CUSTOM', N'Khung năng lực mềm & lãnh đạo tùy biến riêng cho TechNova', 0);

DECLARE @SfiaFrameworkId INT = (SELECT id FROM dbo.CompetencyFrameworks WHERE code = 'SFIA-9' AND is_system = 1);
DECLARE @HrFrameworkId   INT = (SELECT id FROM dbo.CompetencyFrameworks WHERE organization_id = @Org1Id AND code = 'TN-HR-CORE');

-- ============================================================================
-- 5. SEED 26 KỸ NĂNG CHUẨN SFIA 9 (ĐÚNG DẢI BẬC MIN_LEVEL - MAX_LEVEL)
-- ============================================================================
INSERT INTO dbo.Skills (organization_id, framework_id, code, name, category, subcategory, description, min_level, max_level)
VALUES
    -- Development and Implementation
    (NULL, @SfiaFrameworkId, 'PROG', N'Programming / Software Development', N'Development and implementation', N'Systems development', N'Phát triển, xây dựng và kiểm thử thành phần phần mềm theo đặc tả.', 2, 6),
    (NULL, @SfiaFrameworkId, 'SWDN', N'Software Design',                    N'Development and implementation', N'Systems development', N'Thiết kế cấu trúc phần mềm, module, API và mẫu thiết kế.', 2, 6),
    (NULL, @SfiaFrameworkId, 'ARCH', N'Solution Architecture',              N'Strategy and architecture',      N'Technical strategy',  N'Thiết kế kiến trúc giải pháp tổng thể đáp ứng yêu cầu nghiệp vụ.', 4, 7),
    (NULL, @SfiaFrameworkId, 'DBDS', N'Database Design',                    N'Development and implementation', N'Data and analytics',  N'Thiết kế lược đồ cơ sở dữ liệu quan hệ, chuẩn hóa và tối ưu chỉ mục.', 2, 5),
    (NULL, @SfiaFrameworkId, 'SINT', N'Systems Integration and Build',      N'Development and implementation', N'Systems development', N'Tích hợp các thành phần, dịch vụ, CI/CD và tự động hóa build.', 2, 6),
    (NULL, @SfiaFrameworkId, 'TEST', N'Functional Testing',                 N'Development and implementation', N'Systems development', N'Lập kế hoạch và thực thi kiểm thử tự động / thủ công.', 1, 6),
    (NULL, @SfiaFrameworkId, 'HCEV', N'User Experience Design',             N'Development and implementation', N'User experience',     N'Thiết kế trải nghiệm người dùng và giao diện sản phẩm số.', 2, 6),
    (NULL, @SfiaFrameworkId, 'REQM', N'Requirements Definition & Mgmt',     N'Change and transformation',      N'Business analysis',   N'Thu thập, phân tích và quản lý yêu cầu nghiệp vụ hệ thống.', 2, 6),
    (NULL, @SfiaFrameworkId, 'BPRE', N'Business Process Improvement',       N'Change and transformation',      N'Business analysis',   N'Tối ưu hóa quy trình vận hành thông qua giải pháp công nghệ.', 2, 6),
    (NULL, @SfiaFrameworkId, 'PRMG', N'Project Management',                 N'Change and transformation',      N'Project management',  N'Lập kế hoạch, điều phối nguồn lực và quản trị rủi ro dự án.', 4, 7),
    -- Data & AI
    (NULL, @SfiaFrameworkId, 'DTAN', N'Data Modelling and Design',          N'Development and implementation', N'Data and analytics',  N'Mô hình hóa dữ liệu nghiệp vụ và cấu trúc kho dữ liệu.', 2, 5),
    (NULL, @SfiaFrameworkId, 'DENG', N'Data Engineering',                   N'Development and implementation', N'Data and analytics',  N'Xây dựng pipeline thu thập, biến đổi và lưu trữ dữ liệu.', 2, 5),
    (NULL, @SfiaFrameworkId, 'MLNG', N'Machine Learning',                   N'Development and implementation', N'Data and analytics',  N'Phát triển, đánh giá và tích hợp mô hình học máy / AI ứng dụng.', 2, 6),
    (NULL, @SfiaFrameworkId, 'DATM', N'Data Management',                    N'Strategy and architecture',      N'Data management',     N'Quản trị chất lượng, vòng đời và tuân thủ dữ liệu doanh nghiệp.', 2, 6),
    -- Security & Operations
    (NULL, @SfiaFrameworkId, 'SCTY', N'Information Security',               N'Strategy and architecture',      N'Security',            N'Bảo vệ tính bảo mật, toàn vẹn và sẵn sàng của hệ thống thông tin.', 2, 7),
    (NULL, @SfiaFrameworkId, 'PENT', N'Penetration Testing',                N'Delivery and operation',         N'Security services',   N'Đánh giá lỗ hổng bảo mật thông qua kiểm thử xâm nhập.', 3, 6),
    (NULL, @SfiaFrameworkId, 'RELM', N'Release Management',                 N'Delivery and operation',         N'Service transition',  N'Quản lý quy trình phát hành phần mềm an toàn lên môi trường thật.', 2, 6),
    (NULL, @SfiaFrameworkId, 'CFMG', N'Configuration Management',           N'Delivery and operation',         N'Service transition',  N'Quản lý cấu hình hạ tầng, mã nguồn và môi trường triển khai.', 2, 6),
    (NULL, @SfiaFrameworkId, 'ITOP', N'IT Infrastructure Operations',       N'Delivery and operation',         N'Technology mgmt',     N'Vận hành, giám sát hạ tầng máy chủ và dịch vụ đám mây.', 1, 5),
    (NULL, @SfiaFrameworkId, 'NTDS', N'Network Design',                     N'Development and implementation', N'Systems development', N'Thiết kế kiến trúc mạng bảo mật, độ sẵn sàng cao.', 3, 6),
    (NULL, @SfiaFrameworkId, 'SYSP', N'System Software Administration',     N'Delivery and operation',         N'Technology mgmt',     N'Quản trị hệ điều hành, container, runtime và middleware.', 2, 5),
    (NULL, @SfiaFrameworkId, 'PBMG', N'Problem Management',                 N'Delivery and operation',         N'Service operation',   N'Điều tra nguyên nhân gốc rễ (RCA) và xử lý sự cố hệ thống.', 2, 5),
    -- Strategy, Governance & People
    (NULL, @SfiaFrameworkId, 'METL', N'Methods and Tools',                  N'Development and implementation', N'Systems development', N'Chuẩn hóa phương pháp phát triển và công cụ kỹ thuật trong tổ chức.', 3, 6),
    (NULL, @SfiaFrameworkId, 'CNSL', N'Consultancy',                        N'Strategy and architecture',      N'Advice and guidance', N'Tư vấn giải pháp công nghệ cho khách hàng và ban lãnh đạo.', 4, 7),
    (NULL, @SfiaFrameworkId, 'RLMT', N'Stakeholder Relationship Mgmt',      N'Relationships and engagement',   N'Stakeholder mgmt',    N'Quản lý kỳ vọng và phối hợp hiệu quả với các bên liên quan.', 4, 7),
    (NULL, @SfiaFrameworkId, 'PEMT', N'Performance Management',             N'People and skills',              N'People management',   N'Đánh giá hiệu suất, phản hồi và định hướng phát triển nhân sự.', 4, 6);

-- 2 kỹ năng phi kỹ thuật mẫu cho Khung HR tùy biến của Tenant 1
INSERT INTO dbo.Skills (organization_id, framework_id, code, name, category, subcategory, description, min_level, max_level)
VALUES
    (@Org1Id, @HrFrameworkId, 'COMM', N'Technical Communication', N'Core Soft Skills', N'Communication', N'Trình bày giải pháp kỹ thuật rõ ràng trước khách hàng và đội nhóm.', 1, 5),
    (@Org1Id, @HrFrameworkId, 'MENT', N'Mentoring & Coaching',    N'Leadership',       N'People Growth', N'Hướng dẫn, review code và kèm cặp nhân sự cấp dưới.', 2, 6);

-- ============================================================================
-- 6. SEED TIÊU CHÍ BẬC SFIA (SKILL LEVEL DEFINITIONS) CHO CÁC KỸ NĂNG TRỌNG TÂM
-- ============================================================================
DECLARE @SkillProg INT = (SELECT id FROM dbo.Skills WHERE framework_id = @SfiaFrameworkId AND code = 'PROG');
DECLARE @SkillSwdn INT = (SELECT id FROM dbo.Skills WHERE framework_id = @SfiaFrameworkId AND code = 'SWDN');
DECLARE @SkillDbds INT = (SELECT id FROM dbo.Skills WHERE framework_id = @SfiaFrameworkId AND code = 'DBDS');
DECLARE @SkillArch INT = (SELECT id FROM dbo.Skills WHERE framework_id = @SfiaFrameworkId AND code = 'ARCH');
DECLARE @SkillScty INT = (SELECT id FROM dbo.Skills WHERE framework_id = @SfiaFrameworkId AND code = 'SCTY');
DECLARE @SkillSint INT = (SELECT id FROM dbo.Skills WHERE framework_id = @SfiaFrameworkId AND code = 'SINT');

INSERT INTO dbo.SkillLevelDefinitions (skill_id, [level], guiding_phrase, criteria_description)
VALUES
    (@SkillProg, 2, N'Assist — Lập trình theo hướng dẫn',     N'Viết và sửa lỗi các đoạn mã đơn giản theo đặc tả có sẵn dưới sự hướng dẫn.'),
    (@SkillProg, 3, N'Apply — Độc lập phát triển tính năng',  N'Tự chủ thiết kế, cài đặt, unit test các module nghiệp vụ theo chuẩn mã nguồn.'),
    (@SkillProg, 4, N'Enable — Chủ trì thiết kế & review',    N'Xây dựng thành phần phức tạp, tối ưu hiệu năng và review code cho nhóm.'),
    (@SkillProg, 5, N'Ensure — Dẫn dắt tiêu chuẩn kỹ thuật',  N'Định hình chuẩn lập trình, dẫn dắt tái cấu trúc hệ thống quy mô lớn.'),

    (@SkillSwdn, 3, N'Apply — Thiết kế module độc lập',       N'Thiết kế API, cấu trúc lớp và luồng dữ liệu cho tính năng vừa và nhỏ.'),
    (@SkillSwdn, 4, N'Enable — Thiết kế hệ thống đa module',  N'Áp dụng Design Patterns, Layered/Clean Architecture cho hệ thống phức tạp.'),
    (@SkillSwdn, 5, N'Ensure — Thiết kế kiến trúc nền tảng',  N'Chịu trách nhiệm thiết kế phần mềm cốt lõi có tính mở rộng và bảo trì cao.'),

    (@SkillDbds, 3, N'Apply — Thiết kế bảng & truy vấn chuẩn',N'Thiết kế quan hệ 1-N, N-N, khóa ngoại, index cơ bản cho module nghiệp vụ.'),
    (@SkillDbds, 4, N'Enable — Tối ưu hiệu năng & Multi-tenant',N'Thiết kế chiến lược đánh index nâng cao, transaction ACID và phân tách dữ liệu.'),

    (@SkillArch, 4, N'Enable — Đề xuất kiến trúc giải pháp',  N'Đóng góp thiết kế kiến trúc kỹ thuật cho dự án theo tiêu chuẩn tổ chức.'),
    (@SkillArch, 5, N'Ensure — Chủ trì kiến trúc sản phẩm',   N'Chịu trách nhiệm kiến trúc đầu cuối, cân bằng bảo mật, chi phí và khả năng mở rộng.');

-- ============================================================================
-- 7. SEED 4 CHỨC DANH MẪU (CAREER PATH) & ROLE SKILL REQUIREMENTS (TENANT 1)
-- ============================================================================
INSERT INTO dbo.JobRoles (organization_id, title, level_name, description, next_role_id)
VALUES
    (@Org1Id, N'Solution Architect',      'Principal', N'Chủ trì kiến trúc giải pháp tổng thể cho các dự án lớn', NULL);
DECLARE @RoleArch INT = SCOPE_IDENTITY();

INSERT INTO dbo.JobRoles (organization_id, title, level_name, description, next_role_id)
VALUES
    (@Org1Id, N'Senior Backend Engineer', 'Senior',    N'Dẫn dắt kỹ thuật backend, thiết kế hệ thống & bảo mật', @RoleArch);
DECLARE @RoleSenior INT = SCOPE_IDENTITY();

INSERT INTO dbo.JobRoles (organization_id, title, level_name, description, next_role_id)
VALUES
    (@Org1Id, N'Middle Backend Engineer', 'Middle',    N'Phát triển độc lập các module API & tối ưu cơ sở dữ liệu', @RoleSenior);
DECLARE @RoleMiddle INT = SCOPE_IDENTITY();

INSERT INTO dbo.JobRoles (organization_id, title, level_name, description, next_role_id)
VALUES
    (@Org1Id, N'Junior Backend Engineer', 'Junior',    N'Phát triển tính năng cơ bản dưới sự hướng dẫn của Senior', @RoleMiddle);
DECLARE @RoleJunior INT = SCOPE_IDENTITY();

-- Yêu cầu kỹ năng cho Middle & Senior Backend Engineer
INSERT INTO dbo.RoleSkillRequirements (organization_id, job_role_id, skill_id, target_level, is_mandatory)
VALUES
    -- Junior
    (@Org1Id, @RoleJunior, @SkillProg, 2, 1),
    (@Org1Id, @RoleJunior, @SkillDbds, 2, 1),
    -- Middle
    (@Org1Id, @RoleMiddle, @SkillProg, 3, 1),
    (@Org1Id, @RoleMiddle, @SkillSwdn, 3, 1),
    (@Org1Id, @RoleMiddle, @SkillDbds, 3, 1),
    (@Org1Id, @RoleMiddle, @SkillSint, 3, 0),
    -- Senior
    (@Org1Id, @RoleSenior, @SkillProg, 4, 1),
    (@Org1Id, @RoleSenior, @SkillSwdn, 4, 1),
    (@Org1Id, @RoleSenior, @SkillDbds, 4, 1),
    (@Org1Id, @RoleSenior, @SkillScty, 4, 1),
    (@Org1Id, @RoleSenior, @SkillArch, 4, 0),
    -- Solution Architect
    (@Org1Id, @RoleArch,   @SkillArch, 5, 1),
    (@Org1Id, @RoleArch,   @SkillSwdn, 5, 1),
    (@Org1Id, @RoleArch,   @SkillScty, 5, 1);

-- Chức danh mẫu cho Tenant 2 (để test cô lập dữ liệu)
INSERT INTO dbo.JobRoles (organization_id, title, level_name, description, next_role_id)
VALUES (@Org2Id, N'Cloud Software Engineer', 'Middle', N'Kỹ sư phần mềm triển khai dự án Cloud tại VietCloud', NULL);
DECLARE @Org2RoleCloud INT = SCOPE_IDENTITY();

-- ============================================================================
-- 8. SEED NHÂN SỰ (EMPLOYEES) CHO 2 TENANT
-- ============================================================================
INSERT INTO dbo.Employees (organization_id, user_id, department_id, job_role_id, employee_code, full_name, availability_percent, joined_date)
VALUES
    (@Org1Id, @Org1Emp1UserId, @Org1DeptBe, @RoleMiddle,    'TN-001', N'Nguyễn Văn An',   80, '2024-03-01'),
    (@Org1Id, @Org1Emp2UserId, @Org1DeptBe, @RoleSenior,    'TN-002', N'Trần Thị Bình',   50, '2022-07-15'),
    (@Org2Id, @Org2Emp1UserId, @Org2DeptCl, @Org2RoleCloud, 'VC-001', N'Lê Quốc Cường',  100, '2023-11-01');

DECLARE @EmpAnId   INT = (SELECT id FROM dbo.Employees WHERE organization_id = @Org1Id AND employee_code = 'TN-001');
DECLARE @EmpBinhId INT = (SELECT id FROM dbo.Employees WHERE organization_id = @Org1Id AND employee_code = 'TN-002');

-- ============================================================================
-- 9. SEED CHU KỲ ĐÁNH GIÁ & ĐÁNH GIÁ NĂNG LỰC MẪU (TENANT 1)
-- ============================================================================
INSERT INTO dbo.AssessmentCycles (organization_id, name, start_date, end_date, status)
VALUES (@Org1Id, N'Đánh giá năng lực Q4/2026', '2026-10-01', '2026-12-31', 'ACTIVE');
DECLARE @Cycle1Id INT = SCOPE_IDENTITY();

INSERT INTO dbo.EmployeeSkillAssessments
    (organization_id, employee_id, skill_id, cycle_id, self_level, verified_level, evidence_url, evidence_note, status, verified_by_user_id, verified_at)
VALUES
    -- Nguyễn Văn An (Middle hướng lên Senior -> còn hụt SWDN, DBDS, SCTY)
    (@Org1Id, @EmpAnId,   @SkillProg, @Cycle1Id, 4, 4, 'https://github.com/technova/core-api/pull/142', N'Chủ trì refactor module thanh toán', 'VERIFIED',   @Org1ManagerUserId, SYSUTCDATETIME()),
    (@Org1Id, @EmpAnId,   @SkillSwdn, @Cycle1Id, 3, 3, 'https://github.com/technova/core-api/pull/158', N'Thiết kế API v2 theo Layered Architecture', 'VERIFIED', @Org1ManagerUserId, SYSUTCDATETIME()),
    (@Org1Id, @EmpAnId,   @SkillDbds, @Cycle1Id, 3, 3, 'https://github.com/technova/core-api/pull/160', N'Tối ưu chỉ mục báo cáo MSSQL', 'VERIFIED', @Org1ManagerUserId, SYSUTCDATETIME()),
    (@Org1Id, @EmpAnId,   @SkillScty, @Cycle1Id, 3, NULL, 'https://docs.technova.vn/owasp-checklist',    N'Đề xuất checklist OWASP cho API', 'SELF_RATED', NULL, NULL),
    -- Trần Thị Bình (Senior đủ ngưỡng cho Staffing)
    (@Org1Id, @EmpBinhId, @SkillProg, @Cycle1Id, 5, 5, 'https://github.com/technova/platform/pull/88',  N'Dẫn dắt kỹ thuật toàn bộ nền tảng', 'VERIFIED', @Org1ManagerUserId, SYSUTCDATETIME()),
    (@Org1Id, @EmpBinhId, @SkillSwdn, @Cycle1Id, 4, 4, 'https://github.com/technova/platform/pull/91',  N'Thiết kế kiến trúc Multi-tenant',   'VERIFIED', @Org1ManagerUserId, SYSUTCDATETIME()),
    (@Org1Id, @EmpBinhId, @SkillDbds, @Cycle1Id, 4, 4, 'https://github.com/technova/platform/pull/95',  N'Thiết kế schema & tối ưu SQL Server','VERIFIED', @Org1ManagerUserId, SYSUTCDATETIME()),
    (@Org1Id, @EmpBinhId, @SkillScty, @Cycle1Id, 4, 4, 'https://github.com/technova/platform/pull/99',  N'Triển khai RBAC & Security Audit',  'VERIFIED', @Org1ManagerUserId, SYSUTCDATETIME());

-- ============================================================================
-- 10. SEED KHÓA HỌC NỘI BỘ (TRAINING COURSES & COURSE SKILLS)
-- ============================================================================
INSERT INTO dbo.TrainingCourses (organization_id, title, provider, course_url, duration_hours, description)
VALUES
    (@Org1Id, N'Thiết kế kiến trúc Modular & Clean Architecture với TypeScript', N'TechNova Academy', 'https://lms.technova.vn/courses/clean-ts', 16.0, N'Nâng cấp tư duy thiết kế phần mềm từ bậc 3 lên bậc 4.'),
    (@Org1Id, N'SQL Server Performance Tuning & Multi-tenant Indexing',          N'TechNova Academy', 'https://lms.technova.vn/courses/mssql-tuning', 12.0, N'Tối ưu truy vấn phức tạp, Execution Plan và thiết kế schema đa doanh nghiệp.'),
    (@Org1Id, N'OWASP Top 10 & Application Security cho Backend SaaS',           N'TechNova Security','https://lms.technova.vn/courses/appsec-saas', 14.0, N'Thực hành bảo mật JWT, RBAC, chống SQLi và cô lập dữ liệu Tenant.');

DECLARE @CourseSwdn INT = (SELECT id FROM dbo.TrainingCourses WHERE organization_id = @Org1Id AND title LIKE N'Thiết kế kiến trúc%');
DECLARE @CourseDbds INT = (SELECT id FROM dbo.TrainingCourses WHERE organization_id = @Org1Id AND title LIKE N'SQL Server Performance%');
DECLARE @CourseScty INT = (SELECT id FROM dbo.TrainingCourses WHERE organization_id = @Org1Id AND title LIKE N'OWASP Top 10%');

INSERT INTO dbo.CourseSkills (organization_id, course_id, skill_id, from_level, to_level)
VALUES
    (@Org1Id, @CourseSwdn, @SkillSwdn, 3, 4),
    (@Org1Id, @CourseDbds, @SkillDbds, 3, 4),
    (@Org1Id, @CourseScty, @SkillScty, 2, 4);

PRINT N'Seed dữ liệu mẫu SFIA 9 (2 Tenant, 26 kỹ năng SFIA 9, 4 chức danh, khóa học & đánh giá mẫu) thành công!';
GO
