import { z } from "zod";
import { pool } from "../config/database.js";
import { notifyActiveMembers } from "../services/notification.service.js";

const validDate = z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/).refine(value => {
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
});
const postSchema = z.object({
  type: z.enum(["announcement", "event", "moment"]),
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(1).max(3000),
  date: z.union([validDate, z.null()]).optional(),
  category: z.string().trim().max(80).optional(),
  excerpt: z.string().trim().max(280).optional(),
  imageUrl: z.union([z.string().url().max(2000).refine(value => { try { return ["https:", "http:"].includes(new URL(value).protocol); } catch { return false; } }), z.literal("")]).optional(),
  featured: z.boolean().optional()
});

function mapPost(row) {
  return {
    id: row.id, type: row.type, title: row.title, body: row.body,
    date: row.event_date || row.published_at, createdAt: row.created_at,
    publishedAt: row.published_at, category: row.category || "General",
    excerpt: row.excerpt || "", imageUrl: row.image_url || "",
    featured: Boolean(row.is_featured), updatedAt: row.updated_at
  };
}

const selectColumns = `id, type, title, body, event_date, published_at, created_at,
  category, excerpt, image_url, is_featured, updated_at`;

export async function listPublishedPosts(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT ${selectColumns} FROM library_posts
       WHERE status = 'published'
       ORDER BY is_featured DESC, published_at DESC LIMIT 100`
    );
    return res.json({ success: true, count: result.rowCount, posts: result.rows.map(mapPost) });
  } catch (error) { return next(error); }
}

export async function createPost(req, res, next) {
  const parsed = postSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Provide a valid content type, title, story and optional image details." });
  try {
    const { type, title, body, date, category, excerpt, imageUrl, featured } = parsed.data;
    const result = await pool.query(
      `INSERT INTO library_posts (type, title, body, event_date, created_by, category, excerpt, image_url, is_featured)
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9)
       RETURNING ${selectColumns}`,
      [type, title, body, type === "event" ? date || null : null, req.user.id,
        category || (type === "moment" ? "Library Moments" : "General"), excerpt || null,
        imageUrl || null, Boolean(featured)]
    );
    if (type !== "moment") {
      try {
        await notifyActiveMembers(pool, {
          type: type === "event" ? "library_event" : "library_announcement",
          title: type === "event" ? "New library event" : "New library announcement",
          message: title, link: "newsSection", entityType: "library_post", entityId: result.rows[0].id
        });
      } catch (notificationError) {
        console.error("Could not broadcast library update notification:", notificationError.message);
      }
    }
    return res.status(201).json({ success: true, message: type === "moment" ? "Library moment published." : type === "event" ? "Event published successfully." : "Announcement published successfully.", post: mapPost(result.rows[0]) });
  } catch (error) { return next(error); }
}

export async function updatePost(req, res, next) {
  const id = z.string().uuid().safeParse(req.params.id);
  const parsed = postSchema.partial().safeParse(req.body);
  if (!id.success || !parsed.success || Object.keys(parsed.data).length === 0) {
    return res.status(400).json({ success: false, message: "Provide a valid update and content details." });
  }
  try {
    const fields = parsed.data;
    const result = await pool.query(
      `UPDATE library_posts SET
        type = COALESCE($2, type),
        title = COALESCE($3, title),
        body = COALESCE($4, body),
        event_date = CASE WHEN COALESCE($2, type) = 'event' THEN COALESCE($5::date, event_date) ELSE NULL END,
        category = COALESCE($6, category),
        excerpt = COALESCE($7, excerpt),
        image_url = CASE WHEN $8::boolean THEN NULLIF($9, '') ELSE image_url END,
        is_featured = COALESCE($10, is_featured),
        updated_at = NOW()
       WHERE id = $1
       RETURNING ${selectColumns}`,
      [id.data, fields.type ?? null, fields.title ?? null, fields.body ?? null,
        fields.date ?? null, fields.category ?? null, fields.excerpt ?? null,
        Object.prototype.hasOwnProperty.call(fields, "imageUrl"), fields.imageUrl ?? null,
        fields.featured ?? null]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: "This post no longer exists." });
    return res.json({ success: true, message: "Library content updated.", post: mapPost(result.rows[0]) });
  } catch (error) { return next(error); }
}

export async function deletePost(req, res, next) {
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ success: false, message: "Invalid update ID." });
  try {
    const result = await pool.query("DELETE FROM library_posts WHERE id = $1 RETURNING id", [id.data]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: "This update no longer exists." });
    return res.json({ success: true, message: "Library content deleted." });
  } catch (error) { return next(error); }
}
