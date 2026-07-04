// One-time script to create the first admin login account.
// Run it with:  npm run seed
//
// Username/password default to "admin" / "admin123" but can be overridden by
// setting ADMIN_USERNAME / ADMIN_PASSWORD in the .env file. If the user already
// exists we leave it untouched (so re-running is safe and won't reset a
// password you've already changed).
import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../lib/prisma.js";

async function main() {
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "admin123";

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(`User "${username}" already exists — leaving it unchanged.`);
    return;
  }

  // "10" is the bcrypt cost factor: higher = slower to crack, but slower to
  // log in. 10 is a solid default.
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: { username, passwordHash, role: "admin" },
  });

  console.log(`✅ Created admin user "${username}".`);
  console.log(`   Log in with password: ${password}`);
  console.log(`   (Change ADMIN_PASSWORD in .env before seeding for a custom one.)`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
