// A single, shared Prisma client for the whole app.
//
// Importing this file anywhere gives you the SAME client instance, which keeps
// the number of open database connections small — important with Supabase's
// pooler. Prisma 7 connects through a "driver adapter"; for PostgreSQL that is
// @prisma/adapter-pg, which we point at the pooled DATABASE_URL. (Migrations
// use DIRECT_URL instead, configured in prisma.config.ts.)
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

export default prisma;
