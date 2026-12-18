import { z } from "zod";
import { pool } from "../config/database.js";
import { canTransitionAttendance, hasAvailableCapacity } from "../domain/library-rules.js";

const scanSchema = z.object({
  code: z.string().trim().min(3).max(100),
  action: z.enum(["check-in", "check-out"])
});

export async function recordAttendanceScan(req, res, next) {
  const parsed = scanSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Provide a valid membership barcode and attendance action." });

  const client = await pool.connect();
  try {
    const { code, action } = parsed.data;
    await client.query("BEGIN");
    const memberResult = await client.query(
      `SELECT u.id, u.full_name, u.email, u.status, mp.membership_number
       FROM users u JOIN member_profiles mp ON mp.user_id = u.id
       WHERE u.role = 'member'
         AND regexp_replace(UPPER(COALESCE(mp.membership_number, '')), '[^A-Z0-9]', '', 'g')
             = regexp_replace(UPPER($1), '[^A-Z0-9]', '', 'g')
       LIMIT 1 FOR UPDATE OF u`,
      [code]
    );
    if (!memberResult.rowCount || memberResult.rows[0].status !== "active") {
      await client.query("ROLLBACK");
      return res.status(404).json({ success: false, message: "No active approved member matches that membership barcode." });
    }

    const member = memberResult.rows[0];
    if (action === "check-in") await client.query("SELECT pg_advisory_xact_lock(hashtext('amg-library-capacity'))");

    const latest = await client.query(
      "SELECT action FROM attendance_records WHERE member_id = $1 ORDER BY scanned_at DESC LIMIT 1",
      [member.id]
    );
    if (!canTransitionAttendance(latest.rows[0]?.action ?? null, action)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: action === "check-in"
          ? "This member is already checked in."
          : "This member is not currently checked in."
      });
    }

    if (action === "check-in") {
      const occupancy = await client.query(
        `SELECT COUNT(*)::int AS total FROM (
           SELECT DISTINCT ON (member_id) member_id, action
           FROM attendance_records ORDER BY member_id, scanned_at DESC
         ) latest_visits WHERE action = 'check-in'`
      );
      const setting = await client.query("SELECT setting_value FROM library_settings WHERE setting_key = 'capacity' LIMIT 1");
      const capacity = Number(setting.rows[0]?.setting_value) || 100;
      if (!hasAvailableCapacity(occupancy.rows[0].total, capacity)) {
        await client.query("ROLLBACK");
        return res.status(409).json({ success: false, message: `The library has reached its capacity of ${capacity}. Record a check-out before another member checks in.` });
      }
    }

    const inserted = await client.query(
      `INSERT INTO attendance_records (member_id, action, scanned_code, scanned_by, attendance_number)
       VALUES ($1, $2, $3, $4, next_amg_number('A')) RETURNING id, attendance_number, action, scanned_at`,
      [member.id, action, code, req.user.id]
    );
    await client.query("COMMIT");
    return res.status(201).json({
      success: true,
      message: action === "check-in" ? "Member checked in successfully." : "Member checked out successfully.",
      attendance: {
        id: inserted.rows[0].id, attendanceNumber: inserted.rows[0].attendance_number, memberName: member.full_name,
        libraryNumber: member.membership_number, action: inserted.rows[0].action,
        checkInAt: action === "check-in" ? inserted.rows[0].scanned_at : null,
        checkOutAt: action === "check-out" ? inserted.rows[0].scanned_at : null,
        status: action === "check-in" ? "In library" : "Checked out",
        scannedAt: inserted.rows[0].scanned_at
      }
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    return next(error);
  } finally {
    client.release();
  }
}


/**
 * Learner self-service attendance. Identity always comes from the authenticated
 * session; a learner cannot submit another member's ID.
 */
export async function getMyAttendance(req, res, next) {
  try {
    const [visits, latest] = await Promise.all([
      pool.query(
        `WITH ordered_events AS (
           SELECT ar.*,
                  LEAD(ar.action) OVER (ORDER BY ar.scanned_at, ar.id) AS next_action,
                  LEAD(ar.scanned_at) OVER (ORDER BY ar.scanned_at, ar.id) AS next_scanned_at
           FROM attendance_records ar WHERE ar.member_id = $1
         )
         SELECT event.id, event.attendance_number AS "attendanceNumber",
                event.scanned_at AS "checkInAt",
                CASE WHEN event.next_action = 'check-out' THEN event.next_scanned_at END AS "checkOutAt",
                CASE WHEN event.next_action = 'check-out' THEN 'Checked out' ELSE 'In library' END AS status,
                CASE WHEN event.next_action = 'check-out'
                  THEN GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (event.next_scanned_at - event.scanned_at)) / 60))::int
                  ELSE GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (NOW() - event.scanned_at)) / 60))::int
                END AS "durationMinutes", event.source
         FROM ordered_events event WHERE event.action = 'check-in'
         ORDER BY event.scanned_at DESC, event.id DESC LIMIT 20`,
        [req.user.id]
      ),
      pool.query("SELECT action FROM attendance_records WHERE member_id = $1 ORDER BY scanned_at DESC, id DESC LIMIT 1", [req.user.id])
    ]);
    return res.json({ success: true, currentlyInside: latest.rows[0]?.action === "check-in", attendance: visits.rows });
  } catch (error) { return next(error); }
}

export async function recordMyAttendance(req, res, next) {
  const parsed = z.object({ action: z.enum(["check-in", "check-out"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Choose check-in or check-out." });

  const client = await pool.connect();
  try {
    const action = parsed.data.action;
    await client.query("BEGIN");
    const memberResult = await client.query(
      `SELECT u.id, u.full_name, u.status, mp.membership_number
       FROM users u JOIN member_profiles mp ON mp.user_id = u.id
       WHERE u.id = $1 AND u.role = 'member' FOR UPDATE OF u`,
      [req.user.id]
    );
    if (!memberResult.rowCount || memberResult.rows[0].status !== "active" || !memberResult.rows[0].membership_number) {
      await client.query("ROLLBACK");
      return res.status(403).json({ success: false, message: "Only approved, active members with a library card can use self-service attendance." });
    }
    const member = memberResult.rows[0];
    if (action === "check-in") await client.query("SELECT pg_advisory_xact_lock(hashtext('amg-library-capacity'))");

    const latest = await client.query(
      "SELECT action FROM attendance_records WHERE member_id = $1 ORDER BY scanned_at DESC, id DESC LIMIT 1",
      [member.id]
    );
    if (!canTransitionAttendance(latest.rows[0]?.action ?? null, action)) {
      await client.query("ROLLBACK");
      return res.status(409).json({ success: false, message: action === "check-in" ? "You are already checked in to the library." : "You do not have an active library visit to check out." });
    }

    if (action === "check-in") {
      const occupancy = await client.query(
        `SELECT COUNT(*)::int AS total FROM (
           SELECT DISTINCT ON (member_id) member_id, action
           FROM attendance_records ORDER BY member_id, scanned_at DESC, id DESC
         ) latest_visits WHERE action = 'check-in'`
      );
      const setting = await client.query("SELECT setting_value FROM library_settings WHERE setting_key = 'capacity' LIMIT 1");
      const capacity = Number(setting.rows[0]?.setting_value) || 100;
      if (!hasAvailableCapacity(occupancy.rows[0].total, capacity)) {
        await client.query("ROLLBACK");
        return res.status(409).json({ success: false, message: "The library has reached its capacity of " + capacity + ". Please try again when space becomes available." });
      }
    }

    const inserted = await client.query(
      `INSERT INTO attendance_records (member_id, action, scanned_code, scanned_by, attendance_number, source)
       VALUES ($1, $2, $3, $1, next_amg_number('A'), 'member-portal')
       RETURNING id, attendance_number, action, scanned_at`,
      [member.id, action, member.membership_number]
    );
    await client.query("COMMIT");
    return res.status(201).json({
      success: true,
      message: action === "check-in" ? "You are checked in. Welcome to AMG Library!" : "You have checked out successfully. See you again soon!",
      attendance: { id: inserted.rows[0].id, attendanceNumber: inserted.rows[0].attendance_number, action: inserted.rows[0].action, scannedAt: inserted.rows[0].scanned_at, status: action === "check-in" ? "In library" : "Checked out" }
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    return next(error);
  } finally { client.release(); }
}

export async function getAttendanceRecords(req, res, next) {
  try {
    const result = await pool.query(
      `WITH ordered_events AS (
         SELECT ar.*,
                LEAD(ar.action) OVER (PARTITION BY ar.member_id ORDER BY ar.scanned_at, ar.id) AS next_action,
                LEAD(ar.scanned_at) OVER (PARTITION BY ar.member_id ORDER BY ar.scanned_at, ar.id) AS next_scanned_at
         FROM attendance_records ar
       )
       SELECT event.id, event.attendance_number AS "attendanceNumber",
              u.full_name AS "memberName", mp.membership_number AS "libraryNumber",
              event.scanned_at AS "checkInAt",
              CASE WHEN event.next_action = 'check-out' THEN event.next_scanned_at END AS "checkOutAt",
              CASE WHEN event.next_action = 'check-out' THEN 'Checked out' ELSE 'In library' END AS status,
              event.scanned_at AS "scannedAt", event.source AS source,
              CASE WHEN event.next_action = 'check-out' THEN GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (event.next_scanned_at - event.scanned_at)) / 60))::int
                   ELSE GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (NOW() - event.scanned_at)) / 60))::int END AS "durationMinutes"
       FROM ordered_events event
       JOIN users u ON u.id = event.member_id
       JOIN member_profiles mp ON mp.user_id = u.id
       WHERE event.action = 'check-in'
       ORDER BY event.scanned_at DESC, event.id DESC`
    );
    return res.json({ success: true, count: result.rowCount, attendance: result.rows });
  } catch (error) { return next(error); }
}

export async function getAttendanceSummary(req, res, next) {
  try {
    const [days, months, totals] = await Promise.all([
      pool.query(
        `WITH local_today AS (SELECT (NOW() AT TIME ZONE 'Africa/Nairobi')::date AS today),
         days AS (SELECT generate_series(today - 6, today, interval '1 day')::date AS day FROM local_today)
         SELECT to_char(days.day, 'Dy DD Mon') AS label, COUNT(ar.id)::int AS visits
         FROM days LEFT JOIN attendance_records ar
           ON ar.action = 'check-in'
          AND (ar.scanned_at AT TIME ZONE 'Africa/Nairobi')::date = days.day
         GROUP BY days.day ORDER BY days.day`
      ),
      pool.query(
        `WITH local_month AS (SELECT date_trunc('month', NOW() AT TIME ZONE 'Africa/Nairobi')::date AS current_month),
         months AS (SELECT generate_series(current_month - interval '5 months', current_month, interval '1 month')::date AS month FROM local_month)
         SELECT to_char(months.month, 'Mon YY') AS label, COUNT(ar.id)::int AS visits
         FROM months LEFT JOIN attendance_records ar
           ON ar.action = 'check-in'
          AND date_trunc('month', ar.scanned_at AT TIME ZONE 'Africa/Nairobi')::date = months.month
         GROUP BY months.month ORDER BY months.month`
      ),
      pool.query(
        `SELECT (SELECT COUNT(*)::int FROM attendance_records) AS "totalRecords",
         (SELECT COUNT(*)::int FROM (
           SELECT DISTINCT ON (member_id) member_id, action
           FROM attendance_records ORDER BY member_id, scanned_at DESC
         ) latest WHERE action = 'check-in') AS "currentlyInside"`
      )
    ]);
    return res.json({
      success: true,
      summary: {
        days: days.rows,
        months: months.rows,
        totalRecords: Number(totals.rows[0].totalRecords) || 0,
        currentlyInside: Number(totals.rows[0].currentlyInside) || 0
      }
    });
  } catch (error) { return next(error); }
}
