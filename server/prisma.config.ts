// Prisma CLI configuration (used by `prisma migrate`, `prisma studio`, etc).
// `import "dotenv/config"` makes the values from the .env file available.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Schema changes (migrations) must use a DIRECT database connection,
    // NOT the transaction pooler — poolers don't support the operations
    // migrations need. So the CLI uses DIRECT_URL here.
    url: process.env["DIRECT_URL"],
  },
});
