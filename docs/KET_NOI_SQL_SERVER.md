# Kết nối Backend ↔ SQL Server: quy trình, lưu ý và xử lý lỗi

Tài liệu mô tả cách backend (Node.js + TypeScript + Sequelize + driver `tedious`) kết nối tới Microsoft SQL Server, những điểm cần lưu ý khi cấu hình, các lỗi thường gặp và các lỗi đã gặp thực tế trong dự án.

---

## 1. Luồng kết nối tổng quát

```mermaid
flowchart LR
    A["backend/.env"] --> B["src/config/env.ts (dotenv + Zod)"]
    B --> C["src/config/database.ts (new Sequelize, dialect mssql)"]
    C --> D["tedious driver (TDS qua TCP)"]
    D --> E["SQL Server :1433"]
    E --> F["Xác thực SQL Login"]
    F --> G["Mở database sfia_saas_db"]
    G --> H["server.ts: authenticate() thành công rồi mới app.listen()"]
```

### Từng bước trong code

| Bước | File | Việc xảy ra |
| :--- | :--- | :--- |
| 1 | `backend/.env` | Khai báo `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ENCRYPT`, `DB_TRUST_SERVER_CERT`. |
| 2 | `src/config/env.ts` | `dotenv.config()` đọc file `.env` **ở thư mục đang chạy lệnh**, sau đó Zod kiểm tra kiểu và gán giá trị mặc định. Sai cấu hình thì in lỗi và `process.exit(1)` ngay (fail-fast). |
| 3 | `src/config/database.ts` | Tạo instance `Sequelize` với `dialect: 'mssql'`. Sequelize dùng `tedious` để mở kết nối TCP, truyền `encrypt`, `trustServerCertificate` qua `dialectOptions.options`, cấu hình pool (tối đa 10 kết nối, chờ tối đa 30 giây). |
| 4 | `src/server.ts` | Gọi `connectDatabase()` → `sequelize.authenticate()` (chạy một câu `SELECT` thử). Chỉ khi thành công mới `app.listen(PORT)`. Thất bại thì in lỗi và thoát. |
| 5 | `src/models/*` + `src/services/*` | Các truy vấn sau đó dùng lại pool kết nối. Sequelize **không tự tạo database hay bảng**: lược đồ lấy từ `database/init_schema.sql`. Dự án không gọi `sequelize.sync()`. |

### Cách đọc vị trí lỗi theo các tầng

Một lần kết nối đi qua 4 tầng. Mã lỗi cho biết kết nối dừng ở tầng nào:

1. **Đọc cấu hình** (Zod) → lỗi `Cấu hình biến môi trường (.env) không hợp lệ`.
2. **Mạng / TCP** (host, cổng, TCP/IP, firewall) → `ESOCKET`, `ETIMEOUT`, `ENOTFOUND`, `ECONNREFUSED`.
3. **Mã hóa TLS** → lỗi chứng chỉ (`self-signed certificate`...).
4. **Đăng nhập + mở database** → `ELOGIN` (`Login failed for user ...`).

> Gặp `ELOGIN` nghĩa là tầng mạng đã **thông**: Node.js đã chạm tới SQL Server, chỉ còn vấn đề tài khoản, chế độ xác thực hoặc database.

---

## 2. Phía SQL Server cần chuẩn bị

1. **Bật chế độ xác thực hỗn hợp (Mixed Mode)**: SSMS → chuột phải tên server → *Properties* → *Security* → chọn **SQL Server and Windows Authentication mode**.
2. **Có một SQL Login dùng được**: hoặc bật tài khoản `sa`, hoặc (khuyến nghị) tạo login riêng cho ứng dụng (xem mục 3.8).
3. **Bật giao thức TCP/IP và cố định cổng**: *SQL Server Configuration Manager* → *SQL Server Network Configuration* → *Protocols for &lt;tên instance&gt;* → **TCP/IP = Enabled** → tab *IP Addresses* → mục `IPAll`: xóa `TCP Dynamic Ports`, đặt `TCP Port = 1433`.
4. **Restart dịch vụ SQL Server** sau bước 1 và bước 3. Không restart thì thay đổi chưa có hiệu lực.
5. **Tạo database và chạy script** theo đúng thứ tự, nhớ chọn database `sfia_saas_db` trước khi chạy (không chạy trong `master`):
   ```sql
   CREATE DATABASE sfia_saas_db;
   GO
   USE sfia_saas_db;
   GO
   -- Sau đó chạy database/init_schema.sql rồi database/seed_sfia9.sql
   ```

Đoạn SQL bật nhanh bước 1, 2 và 5 (chạy trong SSMS bằng Windows Authentication, sau đó **restart dịch vụ**):

```sql
IF DB_ID('sfia_saas_db') IS NULL CREATE DATABASE sfia_saas_db;
GO
EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE',
     N'Software\Microsoft\MSSQLServer\MSSQLServer', N'LoginMode', REG_DWORD, 2;
GO
ALTER LOGIN [sa] WITH PASSWORD = N'<mat_khau_trong_.env>', CHECK_POLICY = OFF;
ALTER LOGIN [sa] ENABLE;
GO
```

---

## 3. Những lưu ý quan trọng

### 3.1. Luôn chạy lệnh từ thư mục `backend/`
`dotenv` tìm file `.env` theo thư mục hiện tại (`process.cwd()`). Nếu chạy từ thư mục gốc dự án, file `backend/.env` **không được đọc**, Zod dùng giá trị mặc định `DB_PASSWORD=''`, và SQL Server trả về `Login failed`. Lỗi lúc này trông giống sai mật khẩu nhưng nguyên nhân thật là sai thư mục.

```powershell
cd backend
npm run dev
```

### 3.2. Sửa `.env` xong phải khởi động lại server
`tsx watch` chỉ theo dõi các file mã nguồn được import, không theo dõi `.env`. Sau khi sửa `.env`, nhấn `Ctrl + C` rồi chạy lại `npm run dev`.

### 3.3. Ký tự đặc biệt trong mật khẩu
Nếu mật khẩu có ký tự `#`, phải đặt trong dấu nháy kép, vì `dotenv` coi `#` là bắt đầu chú thích:
```env
DB_PASSWORD="Abc#12345"
```
Các ký tự như `@`, `*`, `!` dùng bình thường không cần nháy.

### 3.4. `tedious` không dùng được Windows Authentication tích hợp
SSMS đăng nhập được bằng Windows Authentication **không có nghĩa** backend cũng đăng nhập được. Driver `tedious` cần **SQL Login (tên + mật khẩu)**. Vì vậy bắt buộc phải bật Mixed Mode.

### 3.5. Instance có tên (ví dụ `SQLEXPRESS`)
- **Không** ghi `DB_HOST=localhost\SQLEXPRESS`: `tedious` hiểu toàn bộ chuỗi là tên máy và sẽ báo `ENOTFOUND`.
- Cách khuyến nghị: cố định cổng `1433` cho instance (mục 2, bước 3) rồi giữ `DB_HOST=localhost`, `DB_PORT=1433`.
- Cách thay thế: dùng tùy chọn `instanceName` của `tedious` kết hợp dịch vụ **SQL Server Browser** (UDP 1434). Cách này cần sửa `database.ts` và không được truyền đồng thời `port`. Dự án hiện **chưa** hỗ trợ sẵn.

### 3.6. Mã hóa kết nối (`DB_ENCRYPT`, `DB_TRUST_SERVER_CERT`)
| Môi trường | `DB_ENCRYPT` | `DB_TRUST_SERVER_CERT` |
| :--- | :---: | :---: |
| SQL Server cài trên máy (chứng chỉ tự ký) | `false` | `true` |
| SQL Server trong Docker | `false` hoặc `true` | `true` |
| Azure SQL Database | `true` (bắt buộc) | `false` |

Đặt `DB_ENCRYPT=true` nhưng `DB_TRUST_SERVER_CERT=false` với SQL Server cài trên máy sẽ gây lỗi chứng chỉ tự ký.

### 3.7. `localhost` và IPv6
Node.js mới có thể phân giải `localhost` thành `::1` (IPv6). Nếu SQL Server chỉ lắng nghe IPv4, lỗi sẽ là `connect ECONNREFUSED ::1:1433`. Cách xử lý: đặt `DB_HOST=127.0.0.1`.

### 3.8. Không dùng `sa` khi triển khai thật
`sa` có toàn quyền trên server. Môi trường thật nên tạo login riêng chỉ có quyền đọc/ghi:
```sql
CREATE LOGIN sfia_app WITH PASSWORD = N'<mat_khau_manh>';
GO
USE sfia_saas_db;
CREATE USER sfia_app FOR LOGIN sfia_app;
ALTER ROLE db_datareader ADD MEMBER sfia_app;
ALTER ROLE db_datawriter ADD MEMBER sfia_app;
GO
```
Sau đó đổi `DB_USER=sfia_app` trong `.env`.

### 3.9. Các lưu ý khác
- Không commit file `.env` (đã được loại trừ trong `.gitignore`); chỉ commit `.env.example`.
- `JWT_SECRET` phải có tối thiểu 16 ký tự, nếu không Zod sẽ dừng server ngay khi khởi động.
- Không gọi `sequelize.sync({ force: true })`: lệnh này xóa và tạo lại bảng, làm mất dữ liệu seed cùng các ràng buộc `CHECK` / `INDEX` viết tay trong `init_schema.sql`.

---

## 4. Lỗi thường gặp và cách xử lý

| Lỗi Sequelize / mã `tedious` | Thông báo điển hình | Nguyên nhân | Cách xử lý |
| :--- | :--- | :--- | :--- |
| `SequelizeAccessDeniedError` / `ELOGIN` | `Login failed for user 'sa'.` | Sai mật khẩu, login bị vô hiệu hóa, server chỉ bật Windows Authentication, database chưa tồn tại, hoặc `.env` không được đọc | Xem mục 4.1 để xác định chính xác nguyên nhân |
| `SequelizeConnectionRefusedError` / `ESOCKET` | `connect ECONNREFUSED 127.0.0.1:1433` | Dịch vụ SQL Server đang dừng, TCP/IP chưa bật, sai cổng, instance dùng cổng động | Bật TCP/IP, cố định cổng 1433, restart dịch vụ |
| `SequelizeConnectionError` / `ETIMEOUT` | `Failed to connect to localhost:1433 in 15000ms` | Firewall chặn, sai địa chỉ máy chủ, máy chủ ở xa không truy cập được | Kiểm tra bằng `Test-NetConnection`, mở cổng 1433 trên firewall nếu kết nối từ máy khác |
| `SequelizeHostNotFoundError` / `ESOCKET` | `getaddrinfo ENOTFOUND localhost\SQLEXPRESS` | Ghi tên instance vào `DB_HOST` | Đặt `DB_HOST=localhost` và cố định cổng (mục 3.5) |
| `SequelizeConnectionError` / `ESOCKET` | `self-signed certificate` | `DB_ENCRYPT=true` nhưng không tin chứng chỉ tự ký | Đặt `DB_TRUST_SERVER_CERT=true` hoặc `DB_ENCRYPT=false` khi chạy trên máy |
| `SequelizeConnectionError` / `EINSTLOOKUP` | `Failed to get response from SQL Server Browser` | Dùng `instanceName` nhưng dịch vụ SQL Server Browser đang tắt | Bật SQL Server Browser hoặc chuyển sang cổng cố định |
| Zod (trước khi kết nối) | `Cấu hình biến môi trường (.env) không hợp lệ` | Thiếu biến, sai kiểu, `JWT_SECRET` quá ngắn | Sửa theo tên biến được in ra |
| Lỗi truy vấn (sau khi kết nối) | `Invalid object name 'Organizations'.` | Chưa chạy `init_schema.sql`, hoặc đã chạy nhầm trong database `master` | Chọn `sfia_saas_db` rồi chạy lại script |
| API đăng nhập trả 401 | `Thông tin doanh nghiệp hoặc tài khoản không đúng` | Mật khẩu băm trong seed không khớp (xem mục 5.2), hoặc sai slug/email | Cập nhật lại mật khẩu băm |

### 4.1. Xác định chính xác nguyên nhân `Login failed` (lỗi 18456)
Thông báo gửi về client luôn giống nhau. Lý do cụ thể chỉ ghi trong **nhật ký của SQL Server**: SSMS → *Management* → *SQL Server Logs* → *Current*, tìm dòng `Error: 18456, Severity: 14, State: X`.

| State | Ý nghĩa | Cách xử lý |
| :---: | :--- | :--- |
| 2, 5 | Login không tồn tại | Kiểm tra lại `DB_USER` hoặc tạo login |
| 7 | Login đang bị vô hiệu hóa | `ALTER LOGIN [sa] ENABLE;` |
| 8 | Sai mật khẩu | Đặt lại mật khẩu cho khớp `DB_PASSWORD` |
| 18 | Mật khẩu bắt buộc phải đổi | `ALTER LOGIN ... WITH PASSWORD = ..., CHECK_POLICY = OFF;` |
| 38 | Không mở được database chỉ định (chưa tạo hoặc không có quyền) | Tạo `sfia_saas_db` hoặc cấp quyền cho login |
| 58 | Server chỉ cho phép Windows Authentication | Bật Mixed Mode rồi **restart dịch vụ** |

### 4.2. Lệnh chẩn đoán nhanh (PowerShell)
```powershell
# Kiểm tra cổng 1433 có mở không (TcpTestSucceeded : True là thông)
Test-NetConnection localhost -Port 1433

# Thử đăng nhập đúng thông tin trong .env (cần cài sqlcmd)
sqlcmd -S localhost,1433 -U sa -P "<mat_khau>" -d sfia_saas_db -Q "SELECT DB_NAME() AS db, SUSER_NAME() AS login"
```
Nếu `sqlcmd` đăng nhập được mà backend vẫn lỗi, nguyên nhân nằm ở `.env` hoặc thư mục chạy lệnh (mục 3.1 đến 3.3).

---

## 5. Các lỗi đã gặp trong dự án

### 5.1. `Login failed for user 'sa'` khi chạy `npm run dev`
- **Biểu hiện**: `SequelizeAccessDeniedError`, mã `ELOGIN`, phát sinh tại `connectDatabase()` (`src/config/database.ts`).
- **Phân tích**: mã `ELOGIN` cho thấy TCP tới cổng 1433 đã thông. Lỗi nằm ở tầng đăng nhập / mở database.
- **Nguyên nhân có thể** (theo thứ tự hay gặp): database `sfia_saas_db` chưa được tạo; `sa` đang bị vô hiệu hóa; server chưa bật Mixed Mode; đã bật Mixed Mode nhưng chưa restart dịch vụ.
- **Cách xử lý**: chạy đoạn SQL ở mục 2 (tạo database, bật Mixed Mode, bật `sa` với đúng mật khẩu trong `.env`), restart dịch vụ SQL Server, chạy hai script khởi tạo, rồi chạy lại `npm run dev`. Nếu vẫn lỗi, tra State trong nhật ký SQL Server theo mục 4.1.

### 5.2. Mật khẩu băm trong `seed_sfia9.sql` không khớp `Password@123`
- **Biểu hiện dự kiến**: kết nối DB thành công nhưng đăng nhập bằng các tài khoản mẫu bị trả về 401.
- **Nguyên nhân**: chuỗi bcrypt ban đầu trong file seed không phải là mã băm của `Password@123` (đã kiểm chứng bằng `bcryptjs.compareSync` cho kết quả `false`).
- **Đã sửa**: thay bằng mã băm mới sinh từ `bcryptjs` (10 vòng), đã kiểm chứng khớp `Password@123`.
- **Nếu đã chạy seed cũ**: không cần chạy lại toàn bộ, chỉ cần cập nhật:
  ```sql
  USE sfia_saas_db;
  UPDATE dbo.Users
  SET password_hash = '$2b$10$9BaXiDUQS2kZGxBFdqCmK.2bmsp4W.cL.JxPJszZlj0ghmutss/y2';
  ```
