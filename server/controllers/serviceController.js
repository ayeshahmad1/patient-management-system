// Read-only access to the service catalogue (used to build the token page's
// service checklist). The catalogue is fixed and seeded by seedServices.js.
import prisma from "../lib/prisma.js";

export async function listServices(req, res) {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { id: "asc" },
    select: { id: true, name: true },
  });
  res.json({ services });
}
