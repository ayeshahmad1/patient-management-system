// Seeds the fixed catalogue of billable services. Safe to run multiple times:
// each service is upserted by its unique name, so re-running changes nothing.
// Run with:  npm run seed:services
import "dotenv/config";
import prisma from "../lib/prisma.js";

// Order here becomes the id order (1..5), which the UI uses for display order.
const SERVICES = ["Checkup", "Ultrasound", "TVS", "CTG", "Other Charges"];

async function main() {
  for (const name of SERVICES) {
    await prisma.service.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  const all = await prisma.service.findMany({ orderBy: { id: "asc" } });
  console.log("✅ Services ready:");
  for (const s of all) console.log(`   #${s.id}  ${s.name}`);
}

main()
  .catch((err) => {
    console.error("Service seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
