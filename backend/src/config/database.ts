import { Sequelize } from 'sequelize';
import { env } from './env';

export const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
  host: env.DB_HOST,
  port: env.DB_PORT,
  dialect: 'mssql',
  logging: env.NODE_ENV === 'development' ? false : false,
  dialectOptions: {
    options: {
      encrypt: env.DB_ENCRYPT,
      trustServerCertificate: env.DB_TRUST_SERVER_CERT,
      enableArithAbort: true,
    },
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
});

export async function connectDatabase(): Promise<void> {
  await sequelize.authenticate();
  console.log(`✅ Kết nối SQL Server thành công (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`);
}
