import { AssessmentItem, demoApi, EmployeeItem, SessionInfo, SkillItem } from './api/services';
import './style.css';

type ScreenKey = 'auth' | 'assessments' | 'staffing' | 'roadmap' | 'ai-team';

interface AppState {
  activeScreen: ScreenKey;
  session: SessionInfo | null;
  skills: SkillItem[];
  employees: EmployeeItem[];
  assessments: AssessmentItem[];
  flashMessage: string | null;
  errorMessage: string | null;
}

const state: AppState = {
  activeScreen: 'auth',
  session: null,
  skills: [],
  employees: [],
  assessments: [],
  flashMessage: null,
  errorMessage: null,
};

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractErrorMessage(err: unknown): string {
  const anyErr = err as { response?: { data?: { message?: string } }; message?: string };
  return anyErr?.response?.data?.message || anyErr?.message || 'Đã xảy ra lỗi kết nối API';
}

async function refreshTenantReferenceData(): Promise<void> {
  if (!state.session) return;
  const [skills, employees, assessments] = await Promise.all([
    demoApi.getSkills(),
    demoApi.getEmployees(),
    demoApi.getAssessments(),
  ]);
  state.skills = skills;
  state.employees = employees;
  state.assessments = assessments;
}

async function initSession(): Promise<void> {
  const token = localStorage.getItem('sfia_access_token');
  if (token) {
    try {
      state.session = await demoApi.getMe();
      await refreshTenantReferenceData();
    } catch {
      localStorage.removeItem('sfia_access_token');
      state.session = null;
    }
  }
  renderApp();
}

function setScreen(screen: ScreenKey): void {
  state.activeScreen = screen;
  state.flashMessage = null;
  state.errorMessage = null;
  renderApp();
}

function renderApp(): void {
  const root = document.querySelector<HTMLDivElement>('#app');
  if (!root) return;

  const tenantBox = state.session
    ? `
      <div class="tenant-badge">
        <strong>${escapeHtml(state.session.organization.name)} (${escapeHtml(state.session.organization.slug)})</strong>
        <div>${escapeHtml(state.session.user.email)}</div>
        <div>Role: <b>${escapeHtml(state.session.user.role)}</b> · Gói: ${escapeHtml(state.session.organization.planTier)}</div>
      </div>
    `
    : `
      <div class="tenant-badge">
        <strong>Chưa đăng nhập</strong>
        <div>Hãy đăng nhập ở Màn hình 1 để thao tác dữ liệu Tenant.</div>
      </div>
    `;

  root.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <div class="brand">
          <h1>SFIA 9 &amp; AI Competency SaaS</h1>
          <p>Multi-tenant · Evidence-based · Hybrid AI</p>
        </div>
        ${tenantBox}
        <nav class="nav-list">
          <button class="nav-btn ${state.activeScreen === 'auth' ? 'active' : ''}" data-screen="auth">
            1. Đăng nhập &amp; Đổi Tenant
          </button>
          <button class="nav-btn ${state.activeScreen === 'assessments' ? 'active' : ''}" data-screen="assessments">
            2. Ma trận SFIA 9 &amp; Duyệt đánh giá
          </button>
          <button class="nav-btn ${state.activeScreen === 'staffing' ? 'active' : ''}" data-screen="staffing">
            3. Lọc đa kỹ năng (Relational Division)
          </button>
          <button class="nav-btn ${state.activeScreen === 'roadmap' ? 'active' : ''}" data-screen="roadmap">
            4. Career Gap &amp; Lộ trình học AI
          </button>
          <button class="nav-btn ${state.activeScreen === 'ai-team' ? 'active' : ''}" data-screen="ai-team">
            5. Ghép đội hình dự án AI
          </button>
        </nav>
        ${
          state.session
            ? `<button id="logout-btn" class="btn btn-danger btn-sm" style="margin-top:auto;">Đăng xuất phiên hiện tại</button>`
            : ''
        }
      </aside>

      <main class="content">
        ${state.flashMessage ? `<div class="alert alert-info">${escapeHtml(state.flashMessage)}</div>` : ''}
        ${state.errorMessage ? `<div class="alert alert-error">${escapeHtml(state.errorMessage)}</div>` : ''}
        <div id="screen-container"></div>
      </main>
    </div>
  `;

  root.querySelectorAll<HTMLButtonElement>('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => setScreen(btn.dataset.screen as ScreenKey));
  });

  document.querySelector<HTMLButtonElement>('#logout-btn')?.addEventListener('click', () => {
    localStorage.removeItem('sfia_access_token');
    state.session = null;
    state.skills = [];
    state.employees = [];
    state.assessments = [];
    state.flashMessage = 'Đã đăng xuất khỏi Tenant.';
    renderApp();
  });

  const container = document.querySelector<HTMLDivElement>('#screen-container');
  if (!container) return;

  if (state.activeScreen !== 'auth' && !state.session) {
    container.innerHTML = `
      <div class="card">
        <h3>Yêu cầu xác thực Multi-tenant</h3>
        <p>Vui lòng đăng nhập vào một doanh nghiệp (Tenant) ở <b>Màn hình 1</b> trước khi sử dụng tính năng này.</p>
        <button class="btn" id="go-login-btn">Đi tới Màn hình Đăng nhập</button>
      </div>
    `;
    document
      .querySelector<HTMLButtonElement>('#go-login-btn')
      ?.addEventListener('click', () => setScreen('auth'));
    return;
  }

  switch (state.activeScreen) {
    case 'auth':
      renderAuthScreen(container);
      break;
    case 'assessments':
      renderAssessmentsScreen(container);
      break;
    case 'staffing':
      renderStaffingScreen(container);
      break;
    case 'roadmap':
      renderRoadmapScreen(container);
      break;
    case 'ai-team':
      renderAiTeamScreen(container);
      break;
  }
}

// ============================================================================
// MÀN HÌNH 1: ĐĂNG NHẬP, ĐỔI TENANT & ĐĂNG KÝ DOANH NGHIỆP MỚI
// ============================================================================
function renderAuthScreen(container: HTMLElement): void {
  container.innerHTML = `
    <div class="page-header">
      <h2>1. Đăng nhập, Chuyển đổi Tenant &amp; Khởi tạo Doanh nghiệp SaaS</h2>
      <a class="btn btn-outline btn-sm" href="http://localhost:4000/api-docs" target="_blank" rel="noreferrer">Mở Swagger UI ↗</a>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Đăng nhập theo Doanh nghiệp (Tenant Login)</h3>
        <div class="quick-bar">
          <button type="button" class="btn btn-outline btn-sm" data-preset="technova|manager@technova.vn">
            Điền nhanh: TechNova (Manager)
          </button>
          <button type="button" class="btn btn-outline btn-sm" data-preset="technova|an.nguyen@technova.vn">
            Điền nhanh: TechNova (Employee An)
          </button>
          <button type="button" class="btn btn-outline btn-sm" data-preset="vietcloud|admin@vietcloud.vn">
            Điền nhanh: VietCloud (Tenant 2)
          </button>
        </div>
        <form id="login-form">
          <div class="form-row">
            <label>Mã doanh nghiệp (Organization Slug)</label>
            <input name="organizationSlug" id="login-slug" value="technova" required />
          </div>
          <div class="form-row">
            <label>Email tài khoản</label>
            <input name="email" id="login-email" type="email" value="manager@technova.vn" required />
          </div>
          <div class="form-row">
            <label>Mật khẩu</label>
            <input name="password" id="login-password" type="password" value="Password@123" required />
          </div>
          <button type="submit" class="btn">Đăng nhập &amp; Nạp ngữ cảnh Tenant</button>
        </form>
      </div>

      <div class="card">
        <h3>Đăng ký Doanh nghiệp mới (1 ACID Transaction)</h3>
        <form id="register-form">
          <div class="form-row">
            <label>Tên doanh nghiệp</label>
            <input name="organizationName" placeholder="VD: Alpha Software JSC" required />
          </div>
          <div class="form-row">
            <label>Mã định danh (slug)</label>
            <input name="slug" placeholder="alpha-soft" required />
          </div>
          <div class="form-row">
            <label>Gói dịch vụ SaaS</label>
            <select name="planTier">
              <option value="FREE">FREE</option>
              <option value="PRO" selected>PRO</option>
              <option value="ENTERPRISE">ENTERPRISE</option>
            </select>
          </div>
          <div class="form-row">
            <label>Email ORG_ADMIN đầu tiên</label>
            <input name="adminEmail" type="email" placeholder="admin@alphasoft.vn" required />
          </div>
          <div class="form-row">
            <label>Mật khẩu (tối thiểu 8 ký tự)</label>
            <input name="password" type="password" value="Password@123" required />
          </div>
          <button type="submit" class="btn btn-success">Khởi tạo Tenant mới</button>
        </form>
      </div>
    </div>

    <div class="card">
      <h3>Kiểm chứng cô lập dữ liệu Multi-tenant hiện tại</h3>
      <p style="margin:0 0 8px;color:#475569;font-size:13.5px;">
        Khi chuyển đổi giữa <b>technova</b> và <b>vietcloud</b>, mọi truy vấn đều bị khóa theo <code>organization_id</code> từ JWT:
      </p>
      <div>
        Nhân sự trong Tenant hiện tại: <b>${state.employees.length}</b> ·
        Bản ghi đánh giá: <b>${state.assessments.length}</b> ·
        Kỹ năng khả dụng (SFIA 9 + Custom): <b>${state.skills.length}</b>
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [slug, email] = (btn.dataset.preset || '').split('|');
      (document.querySelector('#login-slug') as HTMLInputElement).value = slug;
      (document.querySelector('#login-email') as HTMLInputElement).value = email;
      (document.querySelector('#login-password') as HTMLInputElement).value = 'Password@123';
    });
  });

  container.querySelector<HTMLFormElement>('#login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    try {
      const data = await demoApi.login({
        organizationSlug: String(formData.get('organizationSlug')),
        email: String(formData.get('email')),
        password: String(formData.get('password')),
      });
      localStorage.setItem('sfia_access_token', data.accessToken);
      state.session = { user: data.user, organization: data.organization };
      await refreshTenantReferenceData();
      state.flashMessage = `Đăng nhập thành công vào Tenant "${data.organization.name}" với quyền ${data.user.role}.`;
      state.errorMessage = null;
      renderApp();
    } catch (err) {
      state.errorMessage = extractErrorMessage(err);
      renderApp();
    }
  });

  container
    .querySelector<HTMLFormElement>('#register-form')
    ?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget as HTMLFormElement);
      try {
        const data = await demoApi.registerOrg({
          organizationName: String(formData.get('organizationName')),
          slug: String(formData.get('slug')),
          planTier: String(formData.get('planTier')),
          adminEmail: String(formData.get('adminEmail')),
          password: String(formData.get('password')),
        });
        localStorage.setItem('sfia_access_token', data.accessToken);
        state.session = { user: data.user, organization: data.organization };
        await refreshTenantReferenceData();
        state.flashMessage = `Đã tạo mới Tenant "${data.organization.name}" và đăng nhập tự động!`;
        state.errorMessage = null;
        renderApp();
      } catch (err) {
        state.errorMessage = extractErrorMessage(err);
        renderApp();
      }
    });
}

// ============================================================================
// MÀN HÌNH 2: MA TRẬN NĂNG LỰC SFIA 9 & DUYỆT ĐÁNH GIÁ CÓ BẰNG CHỨNG
// ============================================================================
function renderAssessmentsScreen(container: HTMLElement): void {
  const isManagerOrAdmin =
    state.session?.user.role === 'MANAGER' || state.session?.user.role === 'ORG_ADMIN';

  container.innerHTML = `
    <div class="page-header">
      <h2>2. Ma trận Năng lực SFIA 9 &amp; Đánh giá dựa trên Bằng chứng</h2>
    </div>

    <div class="card">
      <h3>Gửi Tự đánh giá bậc SFIA kèm Minh chứng (Evidence-based Self-Rating)</h3>
      <form id="self-rate-form" class="grid-2">
        <div>
          <div class="form-row">
            <label>Nhân sự đánh giá</label>
            <select name="employeeId">
              ${state.employees
                .map(
                  (e) =>
                    `<option value="${e.id}">${escapeHtml(e.employee_code)} — ${escapeHtml(
                      e.full_name
                    )} (${escapeHtml(e.jobRole?.title ?? 'Chưa gắn role')})</option>`
                )
                .join('')}
            </select>
          </div>
          <div class="form-row">
            <label>Kỹ năng SFIA 9 / HR (ràng buộc đúng dải bậc hợp lệ)</label>
            <select name="skillId">
              ${state.skills
                .map(
                  (s) =>
                    `<option value="${s.id}">[${escapeHtml(s.code)}] ${escapeHtml(
                      s.name
                    )} (Bậc ${s.min_level}–${s.max_level})</option>`
                )
                .join('')}
            </select>
          </div>
          <div class="form-row">
            <label>Bậc tự đánh giá (1–7)</label>
            <input name="selfLevel" type="number" min="1" max="7" value="4" required />
          </div>
        </div>
        <div>
          <div class="form-row">
            <label>Link minh chứng thực tế (PR GitHub, tài liệu kiến trúc, chứng chỉ)</label>
            <input name="evidenceUrl" type="url" placeholder="https://github.com/org/repo/pull/102" />
          </div>
          <div class="form-row">
            <label>Ghi chú minh chứng</label>
            <textarea name="evidenceNote" rows="3" placeholder="Mô tả đóng góp cụ thể đối chiếu tiêu chí SFIA 9..."></textarea>
          </div>
          <button type="submit" class="btn">Gửi tự đánh giá (SELF_RATED)</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h3>Danh sách Đánh giá trong Tenant (${state.assessments.length})</h3>
      <table>
        <thead>
          <tr>
            <th>Nhân sự</th>
            <th>Kỹ năng SFIA</th>
            <th>Tự chấm</th>
            <th>Đã duyệt</th>
            <th>Minh chứng</th>
            <th>Trạng thái</th>
            <th>Hành động (Manager)</th>
          </tr>
        </thead>
        <tbody>
          ${
            state.assessments.length === 0
              ? `<tr><td colspan="7">Chưa có bản ghi đánh giá nào trong Tenant này.</td></tr>`
              : state.assessments
                  .map((a) => {
                    const pillClass =
                      a.status === 'VERIFIED'
                        ? 'pill-green'
                        : a.status === 'REJECTED'
                        ? 'pill-red'
                        : 'pill-amber';
                    return `
                      <tr>
                        <td><b>${escapeHtml(a.employee?.full_name ?? a.employee_id)}</b></td>
                        <td><code>${escapeHtml(a.skill?.code)}</code> — ${escapeHtml(a.skill?.name)}</td>
                        <td>Level ${a.self_level}</td>
                        <td>${a.verified_level ? `<b>Level ${a.verified_level}</b>` : '—'}</td>
                        <td>
                          ${
                            a.evidence_url
                              ? `<a href="${escapeHtml(a.evidence_url)}" target="_blank" rel="noreferrer">Xem link ↗</a>`
                              : ''
                          }
                          <div style="font-size:12px;color:#64748b;">${escapeHtml(a.evidence_note ?? '')}</div>
                        </td>
                        <td><span class="pill ${pillClass}">${a.status}</span></td>
                        <td>
                          ${
                            isManagerOrAdmin
                              ? `
                                <button class="btn btn-success btn-sm" data-verify="${a.id}" data-level="${a.self_level}">Duyệt L${a.self_level}</button>
                                <button class="btn btn-danger btn-sm" data-reject="${a.id}">Từ chối</button>
                              `
                              : '<span style="font-size:12px;color:#94a3b8;">Chỉ Manager duyệt</span>'
                          }
                        </td>
                      </tr>
                    `;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>
  `;

  container
    .querySelector<HTMLFormElement>('#self-rate-form')
    ?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget as HTMLFormElement);
      const evidenceUrl = String(fd.get('evidenceUrl') || '').trim();
      try {
        await demoApi.selfRate({
          employeeId: Number(fd.get('employeeId')),
          skillId: Number(fd.get('skillId')),
          selfLevel: Number(fd.get('selfLevel')),
          ...(evidenceUrl ? { evidenceUrl } : {}),
          evidenceNote: String(fd.get('evidenceNote') || ''),
        });
        await refreshTenantReferenceData();
        state.flashMessage = 'Đã lưu bản ghi tự đánh giá kỹ năng thành công!';
        state.errorMessage = null;
        renderApp();
      } catch (err) {
        state.errorMessage = extractErrorMessage(err);
        renderApp();
      }
    });

  container.querySelectorAll<HTMLButtonElement>('[data-verify]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await demoApi.verifyAssessment(Number(btn.dataset.verify), {
          status: 'VERIFIED',
          verifiedLevel: Number(btn.dataset.level),
        });
        await refreshTenantReferenceData();
        state.flashMessage = 'Đã xác nhận (VERIFIED) bậc kỹ năng SFIA!';
        renderApp();
      } catch (err) {
        state.errorMessage = extractErrorMessage(err);
        renderApp();
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await demoApi.verifyAssessment(Number(btn.dataset.reject), { status: 'REJECTED' });
        await refreshTenantReferenceData();
        state.flashMessage = 'Đã đánh dấu từ chối (REJECTED) yêu cầu bổ sung bằng chứng.';
        renderApp();
      } catch (err) {
        state.errorMessage = extractErrorMessage(err);
        renderApp();
      }
    });
  });
}

// ============================================================================
// MÀN HÌNH 3: LỌC ĐA KỸ NĂNG (RELATIONAL DIVISION STAFFING)
// ============================================================================
function renderStaffingScreen(container: HTMLElement): void {
  container.innerHTML = `
    <div class="page-header">
      <h2>3. Tìm kiếm &amp; Điều phối Nhân sự Đa kỹ năng (Relational Division SQL)</h2>
    </div>

    <div class="card">
      <h3>Bộ lọc Phép chia Quan hệ (GROUP BY ... HAVING COUNT(DISTINCT skill_id) = @n)</h3>
      <form id="staffing-form">
        <p style="margin:0 0 8px;font-size:13px;color:#475569;">
          Tích chọn các kỹ năng bắt buộc — SQL Server chỉ trả về nhân sự thỏa mãn <b>đồng thời tất cả</b> kỹ năng đã chọn:
        </p>
        <div class="skill-selector-grid">
          ${state.skills
            .slice(0, 14)
            .map(
              (s, idx) => `
              <div class="skill-chip">
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                  <input type="checkbox" name="skillCheck" value="${s.id}" ${idx < 2 ? 'checked' : ''} />
                  <span><b>${escapeHtml(s.code)}</b> (${escapeHtml(s.name)})</span>
                </label>
                <input type="number" data-level-for="${s.id}" min="${s.min_level}" max="${s.max_level}" value="${Math.min(
                3,
                s.max_level
              )}" style="width:54px;" title="Bậc tối thiểu" />
              </div>
            `
            )
            .join('')}
        </div>

        <div class="grid-2" style="margin-top:14px;">
          <div class="form-row">
            <label>Quỹ thời gian trống tối thiểu (% Availability)</label>
            <input type="number" name="minAvailability" min="0" max="100" value="40" />
          </div>
          <div class="form-row" style="justify-content:center;">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:18px;">
              <input type="checkbox" name="includeSelfRated" />
              Bao gồm cả kỹ năng tự đánh giá (SELF_RATED chưa duyệt)
            </label>
          </div>
        </div>

        <button type="submit" class="btn">Chạy truy vấn Relational Division</button>
      </form>
    </div>

    <div class="card" id="staffing-results">
      <h3>Kết quả ứng viên thỏa mãn</h3>
      <p style="color:#64748b;font-size:13.5px;">Nhấn nút tìm kiếm ở trên để lọc ứng viên từ SQL Server.</p>
    </div>
  `;

  container
    .querySelector<HTMLFormElement>('#staffing-form')
    ?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget as HTMLFormElement;
      const checked = Array.from(
        form.querySelectorAll<HTMLInputElement>('input[name="skillCheck"]:checked')
      );
      if (checked.length === 0) {
        alert('Vui lòng chọn ít nhất 1 kỹ năng!');
        return;
      }

      const requiredSkills = checked.map((chk) => {
        const skillId = Number(chk.value);
        const levelInput = form.querySelector<HTMLInputElement>(`[data-level-for="${skillId}"]`);
        return {
          skillId,
          minLevel: Number(levelInput?.value || 3),
        };
      });

      const minAvailability = Number(
        (form.elements.namedItem('minAvailability') as HTMLInputElement).value
      );
      const includeSelfRated = (form.elements.namedItem('includeSelfRated') as HTMLInputElement)
        .checked;

      const resultsEl = document.querySelector<HTMLDivElement>('#staffing-results');
      if (!resultsEl) return;
      resultsEl.innerHTML = '<p>Đang truy vấn SQL Server...</p>';

      try {
        const res = await demoApi.searchStaffing({
          requiredSkills,
          minAvailability,
          includeSelfRated,
        });
        const list = res.data as Array<{
          employeeCode: string;
          fullName: string;
          availabilityPercent: number;
          matchScore: number;
          jobRole?: { title: string } | null;
          matchedSkills: Array<{ skillCode: string; actualLevel: number; requiredLevel: number }>;
        }>;

        resultsEl.innerHTML = `
          <h3>Kết quả: ${list.length} nhân sự đạt đồng thời ${requiredSkills.length} kỹ năng</h3>
          ${
            list.length === 0
              ? '<p>Không có nhân sự nào đạt đồng thời tất cả điều kiện. Hãy thử giảm bậc hoặc hạ % availability.</p>'
              : `
                <table>
                  <thead>
                    <tr>
                      <th>Nhân sự</th>
                      <th>Chức danh</th>
                      <th>% Availability</th>
                      <th>Match Score</th>
                      <th>Kỹ năng đạt chuẩn</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${list
                      .map(
                        (c) => `
                        <tr>
                          <td><b>${escapeHtml(c.employeeCode)} — ${escapeHtml(c.fullName)}</b></td>
                          <td>${escapeHtml(c.jobRole?.title ?? '—')}</td>
                          <td><span class="pill pill-green">${c.availabilityPercent}%</span></td>
                          <td><b>${c.matchScore}/100</b></td>
                          <td>
                            ${c.matchedSkills
                              .map(
                                (s) =>
                                  `<span class="pill pill-amber" style="margin-right:4px;">${escapeHtml(
                                    s.skillCode
                                  )}: L${s.actualLevel} (YC ≥ L${s.requiredLevel})</span>`
                              )
                              .join('')}
                          </td>
                        </tr>
                      `
                      )
                      .join('')}
                  </tbody>
                </table>
              `
          }
        `;
      } catch (err) {
        resultsEl.innerHTML = `<div class="alert alert-error">${escapeHtml(
          extractErrorMessage(err)
        )}</div>`;
      }
    });
}

// ============================================================================
// MÀN HÌNH 4: PHÂN TÍCH CAREER GAP & LỘ TRÌNH HỌC TẬP AI (LEARNING PLAN)
// ============================================================================
function renderRoadmapScreen(container: HTMLElement): void {
  container.innerHTML = `
    <div class="page-header">
      <h2>4. Phân tích Career Gap &amp; Sinh Lộ trình Học tập Cá nhân hóa (AI Copilot)</h2>
    </div>

    <div class="card">
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;">
        <div class="form-row" style="margin:0;min-width:280px;">
          <label>Chọn nhân sự cần phân tích</label>
          <select id="gap-employee-select">
            ${state.employees
              .map(
                (e) =>
                  `<option value="${e.id}">${escapeHtml(e.employee_code)} — ${escapeHtml(
                    e.full_name
                  )} (${escapeHtml(e.jobRole?.title ?? 'Chưa gắn chức danh')})</option>`
              )
              .join('')}
          </select>
        </div>
        <button class="btn btn-outline" id="btn-sql-gap">1. Tính Career Gap (SQL)</button>
        <button class="btn" id="btn-ai-gap">2. AI Phân tích Lỗ hổng</button>
        <button class="btn btn-success" id="btn-ai-roadmap">3. AI Sinh Lộ trình &amp; Lưu DB</button>
      </div>
    </div>

    <div id="gap-output"></div>
    <div class="card" id="saved-plans-box">
      <h3>Các Lộ trình Học tập (LearningPlans) đã lưu trong SQL Server</h3>
      <div id="saved-plans-list">Đang tải...</div>
    </div>
  `;

  const getSelectedEmpId = () =>
    Number((document.querySelector('#gap-employee-select') as HTMLSelectElement)?.value || 0);
  const gapOutput = document.querySelector<HTMLDivElement>('#gap-output')!;

  async function loadSavedPlans(): Promise<void> {
    const box = document.querySelector<HTMLDivElement>('#saved-plans-list');
    if (!box) return;
    try {
      const empId = getSelectedEmpId();
      const plans = (await demoApi.getLearningPlans(empId || undefined)) as Array<{
        id: number;
        title: string;
        ai_analysis_summary: string;
        items: Array<{
          id: number;
          action_title: string;
          action_description: string;
          due_date: string;
          status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
        }>;
      }>;

      if (plans.length === 0) {
        box.innerHTML = '<p style="color:#64748b;font-size:13.5px;">Chưa có lộ trình học tập nào cho nhân sự này.</p>';
        return;
      }

      box.innerHTML = plans
        .map(
          (p) => `
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin-bottom:12px;">
            <strong>${escapeHtml(p.title)}</strong>
            <p style="font-size:13px;color:#475569;margin:4px 0 10px;">${escapeHtml(
              p.ai_analysis_summary
            )}</p>
            <table>
              <thead>
                <tr>
                  <th>Đầu việc đào tạo &amp; thực chiến tạo bằng chứng</th>
                  <th>Hạn hoàn thành</th>
                  <th>Tiến độ</th>
                </tr>
              </thead>
              <tbody>
                ${(p.items || [])
                  .map(
                    (item) => `
                    <tr>
                      <td>
                        <b>${escapeHtml(item.action_title)}</b>
                        <div style="font-size:12px;color:#64748b;">${escapeHtml(
                          item.action_description
                        )}</div>
                      </td>
                      <td>${escapeHtml(item.due_date ?? '—')}</td>
                      <td>
                        <select data-plan-item="${item.id}">
                          <option value="PENDING" ${item.status === 'PENDING' ? 'selected' : ''}>PENDING</option>
                          <option value="IN_PROGRESS" ${item.status === 'IN_PROGRESS' ? 'selected' : ''}>IN_PROGRESS</option>
                          <option value="COMPLETED" ${item.status === 'COMPLETED' ? 'selected' : ''}>COMPLETED</option>
                        </select>
                      </td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
        )
        .join('');

      box.querySelectorAll<HTMLSelectElement>('[data-plan-item]').forEach((sel) => {
        sel.addEventListener('change', async () => {
          await demoApi.updatePlanItemStatus(
            Number(sel.dataset.planItem),
            sel.value as 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
          );
        });
      });
    } catch (err) {
      box.innerHTML = `<div class="alert alert-error">${escapeHtml(extractErrorMessage(err))}</div>`;
    }
  }

  document.querySelector('#gap-employee-select')?.addEventListener('change', () => {
    gapOutput.innerHTML = '';
    void loadSavedPlans();
  });

  document.querySelector('#btn-sql-gap')?.addEventListener('click', async () => {
    const empId = getSelectedEmpId();
    if (!empId) return;
    gapOutput.innerHTML = '<div class="card">Đang tính Career Gap từ SQL Server...</div>';
    try {
      const data = await demoApi.getCareerGap(empId);
      gapOutput.innerHTML = `
        <div class="card">
          <h3>Career Gap SQL: ${escapeHtml(data.employee.fullName)} → Mục tiêu: ${escapeHtml(
        data.targetRole.title
      )} (Sẵn sàng: ${data.summary.readinessPercent}%)</h3>
          <table>
            <thead>
              <tr>
                <th>Kỹ năng</th>
                <th>Bậc mục tiêu</th>
                <th>Bậc VERIFIED</th>
                <th>Tự chấm</th>
                <th>Thiếu hụt (Gap)</th>
                <th>Khóa học gợi ý</th>
              </tr>
            </thead>
            <tbody>
              ${data.gaps
                .map(
                  (g: {
                    skillCode: string;
                    skillName: string;
                    targetLevel: number;
                    verifiedLevel: number;
                    selfLevel: number;
                    gap: number;
                    isMet: boolean;
                    suggestedCourses: Array<{ title: string }>;
                  }) => `
                  <tr>
                    <td><b>${escapeHtml(g.skillCode)}</b> — ${escapeHtml(g.skillName)}</td>
                    <td>Level ${g.targetLevel}</td>
                    <td>Level ${g.verifiedLevel}</td>
                    <td>Level ${g.selfLevel}</td>
                    <td><span class="pill ${g.isMet ? 'pill-green' : 'pill-red'}">${
                    g.isMet ? 'Đạt chuẩn' : `Thiếu ${g.gap} bậc`
                  }</span></td>
                    <td>${
                      g.suggestedCourses.map((c) => escapeHtml(c.title)).join(', ') || '—'
                    }</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (err) {
      gapOutput.innerHTML = `<div class="alert alert-error">${escapeHtml(
        extractErrorMessage(err)
      )}</div>`;
    }
  });

  document.querySelector('#btn-ai-gap')?.addEventListener('click', async () => {
    const empId = getSelectedEmpId();
    if (!empId) return;
    gapOutput.innerHTML = '<div class="card">AI Copilot đang phân tích lỗ hổng năng lực...</div>';
    try {
      const res = await demoApi.analyzeGapAi(empId);
      const ai = res.aiAnalysis;
      gapOutput.innerHTML = `
        <div class="card">
          <h3>Báo cáo AI Gap Analysis <span class="pill pill-amber">${escapeHtml(
            res.aiMode
          )}</span> <span class="pill pill-green">${escapeHtml(ai.readinessVerdict)}</span></h3>
          <p><b>Tổng quan:</b> ${escapeHtml(ai.overallSummary)}</p>
          <p><b>Điểm mạnh:</b> ${ai.strengths.map((s: string) => escapeHtml(s)).join(' · ')}</p>
          <p><b>Trọng tâm ưu tiên:</b></p>
          <ul>${ai.recommendedFocus
            .map((f: string) => `<li>${escapeHtml(f)}</li>`)
            .join('')}</ul>
        </div>
      `;
    } catch (err) {
      gapOutput.innerHTML = `<div class="alert alert-error">${escapeHtml(
        extractErrorMessage(err)
      )}</div>`;
    }
  });

  document.querySelector('#btn-ai-roadmap')?.addEventListener('click', async () => {
    const empId = getSelectedEmpId();
    if (!empId) return;
    gapOutput.innerHTML =
      '<div class="card">AI đang sinh lộ trình học tập và lưu vào SQL Server...</div>';
    try {
      const res = await demoApi.generateRoadmapAi(empId, 8);
      gapOutput.innerHTML = `
        <div class="alert alert-info">
          Đã sinh và lưu lộ trình <b>"${escapeHtml(res.learningPlan.title)}"</b> vào bảng <code>LearningPlans</code> &amp; <code>LearningPlanItems</code> (Chế độ: ${escapeHtml(
        res.aiMode
      )}).
        </div>
      `;
      await loadSavedPlans();
    } catch (err) {
      gapOutput.innerHTML = `<div class="alert alert-error">${escapeHtml(
        extractErrorMessage(err)
      )}</div>`;
    }
  });

  void loadSavedPlans();
}

// ============================================================================
// MÀN HÌNH 5: GHÉP ĐỘI HÌNH DỰ ÁN AI TỪ PROJECT BRIEF (AI STAFFING)
// ============================================================================
function renderAiTeamScreen(container: HTMLElement): void {
  container.innerHTML = `
    <div class="page-header">
      <h2>5. Ghép Đội Hình Dự Án Tự Động từ Project Brief (Hybrid AI Staffing)</h2>
    </div>

    <div class="card">
      <h3>Nhập mô tả dự án (Project Brief)</h3>
      <div class="quick-bar">
        <button type="button" class="btn btn-outline btn-sm" id="preset-fintech">
          Mẫu 1: Dự án Fintech Backend SaaS &amp; Bảo mật OWASP
        </button>
        <button type="button" class="btn btn-outline btn-sm" id="preset-ai">
          Mẫu 2: Dự án Data Pipeline &amp; Tích hợp AI Copilot
        </button>
      </div>

      <form id="ai-team-form">
        <div class="form-row">
          <label>Mô tả yêu cầu dự án</label>
          <textarea name="projectBrief" id="brief-input" rows="4" required>Xây dựng hệ thống Fintech Backend SaaS Multi-tenant bằng Node.js TypeScript, thiết kế cơ sở dữ liệu SQL Server hiệu năng cao và đảm bảo bảo mật ứng dụng chuẩn OWASP Top 10.</textarea>
        </div>
        <div class="grid-2">
          <div class="form-row">
            <label>Quy mô đội hình đề xuất (Team Size)</label>
            <input type="number" name="teamSize" min="1" max="6" value="2" />
          </div>
          <div class="form-row">
            <label>Ngưỡng % Availability tối thiểu</label>
            <input type="number" name="minAvailability" min="10" max="100" value="40" />
          </div>
        </div>
        <button type="submit" class="btn">AI Bóc tách Kỹ năng SFIA &amp; Đề xuất Đội hình</button>
      </form>
    </div>

    <div id="ai-team-output"></div>
  `;

  document.querySelector('#preset-fintech')?.addEventListener('click', () => {
    (document.querySelector('#brief-input') as HTMLTextAreaElement).value =
      'Xây dựng hệ thống Fintech Backend SaaS Multi-tenant bằng Node.js TypeScript, thiết kế cơ sở dữ liệu SQL Server hiệu năng cao và đảm bảo bảo mật ứng dụng chuẩn OWASP Top 10.';
  });

  document.querySelector('#preset-ai')?.addEventListener('click', () => {
    (document.querySelector('#brief-input') as HTMLTextAreaElement).value =
      'Phát triển nền tảng tích hợp Machine Learning / LLM Copilot kết hợp xây dựng API Backend Clean Architecture và tối ưu truy vấn dữ liệu.';
  });

  container
    .querySelector<HTMLFormElement>('#ai-team-form')
    ?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget as HTMLFormElement);
      const output = document.querySelector<HTMLDivElement>('#ai-team-output')!;
      output.innerHTML =
        '<div class="card">Đang bóc tách yêu cầu SFIA 9, lọc ứng viên SQL Server và xếp hạng đội hình...</div>';

      try {
        const res = await demoApi.recommendTeamAi({
          projectBrief: String(fd.get('projectBrief')),
          teamSize: Number(fd.get('teamSize')),
          minAvailability: Number(fd.get('minAvailability')),
          includeSelfRated: true,
        });

        output.innerHTML = `
          <div class="card">
            <h3>Bước 1 — Kỹ năng SFIA 9 do AI bóc tách <span class="pill pill-amber">${escapeHtml(
              res.aiMode
            )}</span></h3>
            <table>
              <thead>
                <tr><th>Mã SFIA</th><th>Tên kỹ năng</th><th>Bậc tối thiểu</th><th>Lý do trích xuất</th></tr>
              </thead>
              <tbody>
                ${res.extractedRequirements
                  .map(
                    (r: {
                      skillCode: string;
                      skillName: string;
                      minLevel: number;
                      reason: string;
                    }) => `
                    <tr>
                      <td><code><b>${escapeHtml(r.skillCode)}</b></code></td>
                      <td>${escapeHtml(r.skillName)}</td>
                      <td>Level ≥ ${r.minLevel}</td>
                      <td>${escapeHtml(r.reason)}</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <div class="card">
            <h3>Bước 2 &amp; 3 — Các Phương án Đội hình Tối ưu (Đã kiểm tra Zod)</h3>
            <p style="font-size:13.5px;color:#475569;">${escapeHtml(
              res.recommendation.briefSummary
            )}</p>
            ${
              res.recommendation.options.length === 0
                ? '<p>Không có phương án khả thi với ngưỡng availability hiện tại.</p>'
                : res.recommendation.options
                    .map(
                      (opt: {
                        optionName: string;
                        strategy: string;
                        confidenceScore: number;
                        tradeOffs: string;
                        members: Array<{
                          employeeId: number;
                          assignedRole: string;
                          reason: string;
                        }>;
                      }) => `
                      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:14px;margin-bottom:14px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                          <strong>${escapeHtml(opt.optionName)}</strong>
                          <span class="pill pill-green">Độ tin cậy: ${opt.confidenceScore}/100</span>
                        </div>
                        <div style="font-size:13px;color:#334155;margin:6px 0;"><b>Chiến lược:</b> ${escapeHtml(
                          opt.strategy
                        )}</div>
                        <ul style="margin:8px 0;">
                          ${opt.members
                            .map(
                              (m) =>
                                `<li><b>${escapeHtml(m.assignedRole)}</b> (Emp #${
                                  m.employeeId
                                }): ${escapeHtml(m.reason)}</li>`
                            )
                            .join('')}
                        </ul>
                        <div style="font-size:12.5px;color:#64748b;"><b>Đánh đổi (Trade-offs):</b> ${escapeHtml(
                          opt.tradeOffs
                        )}</div>
                      </div>
                    `
                    )
                    .join('')
            }
          </div>
        `;
      } catch (err) {
        output.innerHTML = `<div class="alert alert-error">${escapeHtml(
          extractErrorMessage(err)
        )}</div>`;
      }
    });
}

void initSession();
