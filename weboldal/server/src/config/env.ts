import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  CORS_ORIGIN: z.string().optional()
});

export const env = envSchema.parse(process.env);

export const corsOrigins: string[] | "*" = (() => {
  const raw = env.CORS_ORIGIN?.trim();
  if (!raw) return "*";

  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.length ? parts : "*";
})();
