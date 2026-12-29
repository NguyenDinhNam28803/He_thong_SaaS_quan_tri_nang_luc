import { createApp } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import './models';

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();

    const app = createApp();
    app.listen(env.PORT, () => {
      console.log(`🚀 SFIA 9 SaaS API (Node.js TypeScript MVC) đang chạy tại http://localhost:${env.PORT}`);
      console.log(`📘 Swagger UI: http://localhost:${env.PORT}/api-docs`);
    });
  } catch (error) {
    console.error('❌ Khởi động server thất bại:', error);
    process.exit(1);
  }
}

void bootstrap();
