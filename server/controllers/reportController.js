// Revenue reporting. All figures are computed live from the database with SQL
// aggregation (GROUP BY / SUM) — there are no cached totals anywhere.
import prisma from "../lib/prisma.js";

// GET /api/reports/revenue?date=YYYY-MM-DD
// Returns a per-category breakdown (patient count + total) and the grand total
// for the given calendar date (server local time).
export async function getDailyRevenue(req, res) {
  const dateStr = String(req.query.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return res.status(400).json({ error: "Provide a date as YYYY-MM-DD." });
  }

  // Match against the stored clinic-day (visitDay), so the report always lines
  // up with how tokens were dated — independent of any server's timezone.
  const day = new Date(dateStr);
  if (Number.isNaN(day.getTime())) {
    return res.status(400).json({ error: "That date is not valid." });
  }

  // One grouped query does the counting and summing per service in the DB.
  const [services, grouped] = await Promise.all([
    prisma.service.findMany({ orderBy: { id: "asc" } }),
    prisma.billItem.groupBy({
      by: ["serviceId"],
      where: { visit: { visitDay: day } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  const statsById = new Map(grouped.map((g) => [g.serviceId, g]));

  // List every category (including those with zero revenue that day) so the
  // report is complete and stable.
  const categories = services.map((s) => {
    const g = statsById.get(s.id);
    return {
      serviceId: s.id,
      name: s.name,
      patientCount: g?._count._all ?? 0,
      total: g?._sum.amount ? Number(g._sum.amount) : 0,
    };
  });

  const grandTotal = categories.reduce((sum, c) => sum + c.total, 0);

  res.json({ date: dateStr, categories, grandTotal });
}
