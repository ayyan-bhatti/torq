import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

// Match Next.js's own env file convention (.env.local) instead of dotenv's default ".env".
loadEnv({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mts",
  },
  datasource: {
    // Migrations always need a direct (non-pooled) connection.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
