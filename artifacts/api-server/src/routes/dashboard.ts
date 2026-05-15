import { Router }    from "express";
import { db }        from "@workspace/db";
import { sql }       from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router = Router();

router.get("/dashboard/analytics", requireAuth, async (req, res, next) => {
  try {
    const [
      sessionsResult,
      queriesResult,
      cacheHitResult,
      avgConfResult,
      confidenceResult,
      trendResult,
    ] = await Promise.all([
      db.execute(sql`SELECT COUNT(*) as count FROM ai_sessions`),
      db.execute(sql`SELECT COUNT(*) as count FROM query_logs`),
      db.execute(sql`SELECT ROUND(AVG(CASE WHEN cache_hit THEN 1.0 ELSE 0.0 END) * 100, 1) as rate FROM query_logs`),
      db.execute(sql`SELECT COALESCE(AVG(confidence_score), 0) as avg FROM query_logs WHERE confidence_score IS NOT NULL`),
      db.execute(sql`
        SELECT
          CASE WHEN confidence_score > 0.85 THEN 'عالية'
               WHEN confidence_score >= 0.60 THEN 'متوسطة'
               ELSE 'منخفضة' END as name,
          COUNT(*) as value
        FROM query_logs
        WHERE confidence_score IS NOT NULL
        GROUP BY 1
      `),
      db.execute(sql`
        SELECT TO_CHAR(timestamp, 'MM/DD') as date, COUNT(*) as count
        FROM query_logs
        WHERE timestamp > NOW() - INTERVAL '7 days'
        GROUP BY TO_CHAR(timestamp, 'MM/DD')
        ORDER BY MIN(timestamp)
      `),
    ]);

    res.json({
      totalSessions:  Number((sessionsResult   as any).rows[0]?.count   ?? 0),
      totalQueries:   Number((queriesResult    as any).rows[0]?.count   ?? 0),
      cacheHitRate:   Number((cacheHitResult   as any).rows[0]?.rate    ?? 0),
      avgConfidence:  Number((avgConfResult    as any).rows[0]?.avg     ?? 0),
      confidenceDist: (confidenceResult as any).rows.map((r: any) => ({ name: r.name, value: Number(r.value) })),
      queryTrend:     (trendResult as any).rows.map((r: any) => ({ date: r.date, count: Number(r.count) })),
      topUsers:       [],
    });
  } catch (e) { next(e); }
});

export default router;
