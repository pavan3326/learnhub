/*
 * Seeds the demo RM account "john.doe" for the integrated SSO launch journey.
 * Idempotent — safe to re-run. Creates the user plus enrollments, unit
 * progress, learning-path progress, points and a learner profile so the
 * learner dashboard renders populated (not empty).
 *
 *   node _seed_john_doe.cjs
 */
const { Client } = require("pg");
const bcrypt = require("bcrypt");

const DB = {
  host: "34.46.225.176",
  port: 5432,
  database: "click_analytics",
  user: "postgres",
  password: "Sheldon@01",
};

const USERNAME = "john.doe";
const NAME = "John Doe";
const EMAIL = "john.doe@wealthforce.ai";
const PASSWORD = "password123";

async function main() {
  const c = new Client(DB);
  await c.connect();
  try {
    const passwordHash = bcrypt.hashSync(PASSWORD, 10);

    // ── 1. Upsert the user ──────────────────────────────────────────────
    let userId;
    const existing = await c.query(
      "SELECT id FROM learnhub.users WHERE username = $1",
      [USERNAME]
    );
    if (existing.rowCount > 0) {
      userId = existing.rows[0].id;
      await c.query(
        `UPDATE learnhub.users
            SET password_hash = $1, name = $2, email = $3, role = 'learner',
                department = $4, job_title = $5, is_active = true,
                email_verified = true, updated_at = now()
          WHERE id = $6`,
        [passwordHash, NAME, EMAIL, "Wealth Management", "Relationship Manager", userId]
      );
      console.log(`Updated existing user ${USERNAME} (${userId})`);
    } else {
      const ins = await c.query(
        `INSERT INTO learnhub.users
           (username, email, password_hash, name, role, department, job_title, is_active, email_verified)
         VALUES ($1, $2, $3, $4, 'learner', $5, $6, true, true)
         RETURNING id`,
        [USERNAME, EMAIL, passwordHash, NAME, "Wealth Management", "Relationship Manager"]
      );
      userId = ins.rows[0].id;
      console.log(`Created user ${USERNAME} (${userId})`);
    }

    // ── 2. System role: learner ─────────────────────────────────────────
    await c.query(
      `INSERT INTO learnhub.user_system_roles (user_id, system_role)
       SELECT $1, 'learner'
       WHERE NOT EXISTS (
         SELECT 1 FROM learnhub.user_system_roles
          WHERE user_id = $1 AND system_role = 'learner')`,
      [userId]
    );

    // ── 3. Gamification points ──────────────────────────────────────────
    await c.query(
      `INSERT INTO learnhub.user_points
         (user_id, total_points, level, current_streak, longest_streak,
          courses_completed, lessons_completed, badges_earned,
          total_time_spent_mins, last_activity_date)
       VALUES ($1, 1240, 4, 5, 9, 1, 18, 3, 640, now())
       ON CONFLICT (user_id) DO UPDATE SET
         total_points = excluded.total_points,
         level = excluded.level,
         current_streak = excluded.current_streak,
         longest_streak = excluded.longest_streak,
         courses_completed = excluded.courses_completed,
         lessons_completed = excluded.lessons_completed,
         badges_earned = excluded.badges_earned,
         total_time_spent_mins = excluded.total_time_spent_mins,
         last_activity_date = now(),
         updated_at = now()`,
      [userId]
    );

    // ── 4. Learner profile (so onboarding does not block the dashboard) ──
    await c.query(
      `INSERT INTO learnhub.learner_profiles
         (user_id, primary_role, experience_level, learning_goals, weekly_time_hours, completed_at)
       VALUES ($1, 'Relationship Manager', 'intermediate', $2::jsonb, '5', now())
       ON CONFLICT (user_id) DO UPDATE SET
         primary_role = excluded.primary_role,
         experience_level = excluded.experience_level,
         learning_goals = excluded.learning_goals,
         weekly_time_hours = excluded.weekly_time_hours,
         completed_at = now(),
         updated_at = now()`,
      [userId, JSON.stringify(["Mutual Funds", "Wealth Management", "Client Advisory"])]
    );

    // ── 5. Product enrollments + unit progress ──────────────────────────
    const products = await c.query(
      "SELECT product_id, title FROM learnhub.cms_products WHERE status = 'published' ORDER BY title"
    );
    // First product fully completed, the rest in progress at 60%.
    for (let i = 0; i < products.rows.length; i++) {
      const p = products.rows[i];
      const ratio = i === 0 ? 1.0 : 0.6;

      const units = await c.query(
        `SELECT DISTINCT mu.unit_id
           FROM learnhub.cms_product_modules pm
           JOIN learnhub.cms_module_units mu ON mu.module_id = pm.module_id
          WHERE pm.product_id = $1`,
        [p.product_id]
      );
      const unitIds = units.rows.map((r) => r.unit_id);
      const completeCount = Math.round(unitIds.length * ratio);
      const pct = unitIds.length > 0
        ? Math.round((completeCount / unitIds.length) * 100)
        : Math.round(ratio * 100);
      const status = pct >= 100 ? "completed" : "in_progress";
      const completedAt = status === "completed" ? new Date() : null;

      const ex = await c.query(
        "SELECT enrollment_id FROM learnhub.cms_product_enrollments WHERE user_id = $1 AND product_id = $2",
        [userId, p.product_id]
      );
      if (ex.rowCount > 0) {
        await c.query(
          `UPDATE learnhub.cms_product_enrollments
              SET status = $1, progress = $2, started_at = now() - interval '20 days',
                  completed_at = $3, last_accessed_at = now() - interval '1 day', updated_at = now()
            WHERE enrollment_id = $4`,
          [status, pct, completedAt, ex.rows[0].enrollment_id]
        );
      } else {
        await c.query(
          `INSERT INTO learnhub.cms_product_enrollments
             (user_id, product_id, status, progress, enrolled_at, started_at,
              completed_at, last_accessed_at, due_date)
           VALUES ($1, $2, $3, $4, now() - interval '25 days', now() - interval '20 days',
                   $5, now() - interval '1 day', (now() + interval '15 days')::date)`,
          [userId, p.product_id, status, pct, completedAt]
        );
      }

      for (let u = 0; u < unitIds.length; u++) {
        const done = u < completeCount;
        const inProgress = u === completeCount;
        if (!done && !inProgress) continue; // leave the rest "not started"
        const uStatus = done ? "completed" : "in_progress";
        const uPct = done ? 100 : 45;
        const uCompleted = done ? new Date() : null;
        const uSecs = done ? 900 : 300;

        const uex = await c.query(
          "SELECT progress_id FROM learnhub.cms_unit_progress WHERE user_id = $1 AND unit_id = $2",
          [userId, unitIds[u]]
        );
        if (uex.rowCount > 0) {
          await c.query(
            `UPDATE learnhub.cms_unit_progress
                SET status = $1, progress_percent = $2, started_at = now() - interval '18 days',
                    completed_at = $3, last_accessed_at = now() - interval '1 day', time_spent_secs = $4
              WHERE progress_id = $5`,
            [uStatus, uPct, uCompleted, uSecs, uex.rows[0].progress_id]
          );
        } else {
          await c.query(
            `INSERT INTO learnhub.cms_unit_progress
               (user_id, unit_id, status, progress_percent, started_at,
                completed_at, last_accessed_at, time_spent_secs)
             VALUES ($1, $2, $3, $4, now() - interval '18 days', $5, now() - interval '1 day', $6)`,
            [userId, unitIds[u], uStatus, uPct, uCompleted, uSecs]
          );
        }
      }
      console.log(`Enrolled in "${p.title}" — ${pct}% (${completeCount}/${unitIds.length} units)`);
    }

    // ── 6. Learning-path progress ───────────────────────────────────────
    const paths = await c.query(
      "SELECT path_id, title FROM learnhub.cms_learning_paths WHERE status = 'published' ORDER BY title"
    );
    const pathPcts = [100, 55, 20];
    for (let i = 0; i < Math.min(paths.rows.length, 3); i++) {
      const pa = paths.rows[i];
      const pct = pathPcts[i];
      const pStatus = pct >= 100 ? "completed" : "in_progress";
      const tu = await c.query(
        "SELECT count(*)::int AS n FROM learnhub.cms_learning_path_units WHERE path_id = $1",
        [pa.path_id]
      );
      const total = tu.rows[0].n || 10;
      const done = Math.round((total * pct) / 100);
      const completedAt = pct >= 100 ? new Date() : null;

      const pex = await c.query(
        "SELECT progress_id FROM learnhub.cms_path_progress WHERE user_id = $1 AND path_id = $2",
        [userId, pa.path_id]
      );
      if (pex.rowCount > 0) {
        await c.query(
          `UPDATE learnhub.cms_path_progress
              SET status = $1, units_completed = $2, total_units = $3, progress_percent = $4,
                  started_at = now() - interval '22 days', completed_at = $5,
                  last_accessed_at = now() - interval '2 days'
            WHERE progress_id = $6`,
          [pStatus, done, total, pct, completedAt, pex.rows[0].progress_id]
        );
      } else {
        await c.query(
          `INSERT INTO learnhub.cms_path_progress
             (user_id, path_id, status, units_completed, total_units, progress_percent,
              started_at, completed_at, last_accessed_at)
           VALUES ($1, $2, $3, $4, $5, $6, now() - interval '22 days', $7, now() - interval '2 days')`,
          [userId, pa.path_id, pStatus, done, total, pct, completedAt]
        );
      }
      console.log(`Path progress: "${pa.title}" — ${pct}%`);
    }

    console.log("\nDone. Demo RM account ready:");
    console.log(`  username: ${USERNAME}`);
    console.log(`  password: ${PASSWORD}`);
    console.log(`  userId:   ${userId}`);
  } finally {
    await c.end();
  }
}

main().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exitCode = 1;
});
