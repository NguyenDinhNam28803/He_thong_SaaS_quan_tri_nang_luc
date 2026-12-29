import { apiClient } from './api/client';

const appEl = document.querySelector<HTMLDivElement>('#app');

if (appEl) {
  appEl.innerHTML = `
    <main style="font-family: system-ui, sans-serif; max-width: 820px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #1e293b;">
      <h1 style="margin-bottom: 8px;">SFIA 9 &amp; AI Competency SaaS (Demo Client)</h1>
      <p style="color: #475569; margin-top: 0;">
        Khung giao diện Vite + TypeScript + Axios tối giản sẵn sàng cho 5 màn hình nghiệp vụ MVP.
      </p>

      <section style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <h2 style="margin-top: 0; font-size: 18px;">Kiểm tra kết nối Backend API</h2>
        <button id="check-health-btn" style="padding: 8px 16px; cursor: pointer;">Kiểm tra /health</button>
        <pre id="health-output" style="background: #f8fafc; padding: 12px; border-radius: 6px; margin-top: 12px; overflow: auto;">Chưa kiểm tra</pre>
      </section>

      <section style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px;">
        <h2 style="margin-top: 0; font-size: 18px;">5 Màn hình Demo dự kiến (Tuần 4)</h2>
        <ol>
          <li>Đăng nhập &amp; Chuyển đổi Tenant (Multi-tenant JWT)</li>
          <li>Ma trận Năng lực SFIA 9 &amp; Duyệt đánh giá có bằng chứng</li>
          <li>Tìm kiếm &amp; Lọc đa kỹ năng (Relational Division + % Availability)</li>
          <li>Phân tích Career Gap &amp; Lộ trình học tập AI (LearningPlan)</li>
          <li>Ghép đội hình dự án AI từ Project Brief (AI Staffing)</li>
        </ol>
      </section>
    </main>
  `;

  const btn = document.querySelector<HTMLButtonElement>('#check-health-btn');
  const output = document.querySelector<HTMLPreElement>('#health-output');

  btn?.addEventListener('click', async () => {
    if (!output) return;
    output.textContent = 'Đang gọi /health...';
    try {
      const res = await apiClient.get('/health');
      output.textContent = JSON.stringify(res.data, null, 2);
    } catch (err) {
      output.textContent = `Không kết nối được Backend (${String(err)})`;
    }
  });
}
