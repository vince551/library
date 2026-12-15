import { z } from "zod";
import { pool } from "../config/database.js";

const querySchema = z.object({
  type: z.string().trim().max(60).optional().default(""),
  limit: z.coerce.number().int().min(1).max(100).optional().default(75)
});

// Librarian-only, read-only view. Deliberately excludes audit JSON details,
// which may contain personal data such as dates of birth or contact details.
export async function getSecurityEvents(req, res, next) {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid security event filters." });
  }
  try {
    const result = await pool.query(
      `SELECT * FROM (
        SELECT
          'security-' || se.id::text AS id,
          se.created_at,
          se.event_type AS action,
          COALESCE(actor.full_name, 'Unknown account') AS actor_name,
          'security'::text AS source,
          NULL::text AS entity_type,
          NULL::text AS entity_id,
          host(se.ip_address) AS ip_address,
          LEFT(COALESCE(se.user_agent, ''), 180) AS user_agent
        FROM security_events se
        LEFT JOIN users actor ON actor.id = se.user_id
        UNION ALL
        SELECT
          'audit-' || al.id::text AS id,
          al.created_at,
          al.action,
          COALESCE(actor.full_name, 'System') AS actor_name,
          'audit'::text AS source,
          al.entity_type,
          al.entity_id::text AS entity_id,
          NULL::text AS ip_address,
          NULL::text AS user_agent
        FROM audit_logs al
        LEFT JOIN users actor ON actor.id = al.user_id
      ) events
      WHERE ($1 = '' OR action = $1)
      ORDER BY created_at DESC
      LIMIT $2`,
      [parsed.data.type, parsed.data.limit]
    );
    return res.json({ success: true, count: result.rowCount, events: result.rows });
  } catch (error) {
    return next(error);
  }
}
