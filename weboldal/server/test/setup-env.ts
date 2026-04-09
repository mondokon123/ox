process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";
process.env.PORT = process.env.PORT ?? "0";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://onyxia:onyxia_password@localhost:5432/onyxia_test?schema=public";

