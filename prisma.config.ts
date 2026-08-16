import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // Generation does not connect to the database; this fallback keeps CI builds deterministic.
    url: process.env.DATABASE_URL ?? 'mysql://user:password@localhost:3306/user_service',
  },
});
