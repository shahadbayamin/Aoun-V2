/**
 * Build for cloud hosting (Vercel, run as "npm run vercel-build"):
 *   1. database: apply migrations (tracked in _taree_migrations) — same files the Mac app uses
 *   2. secrets: generate the encryption keys once and keep them in the database (unless set as env vars)
 *   2b. optional one-time copy of another Aoun database (IMPORT_FROM_DATABASE_URL)
 *   3. demo data: load it only into an empty database (or with ALLOW_RESEED=yes)
 *   4. prisma generate + next build
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import pg from "pg";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const log = (...a) => console.log("[aoun-build]", ...a);
const run = (cmd, args, extraEnv = {}) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: "inherit", env: { ...process.env, ...extraEnv } });
  if (r.status !== 0) { console.error(`[aoun-build] ${cmd} ${args.join(" ")} failed`); process.exit(r.status || 1); }
};

// Vercel databases (Neon, Prisma Postgres) expose several URLs; use a plain postgres:// one.
const plain = (u) => !!u && /^postgres(ql)?:\/\//.test(u);
process.env.DATABASE_URL = [process.env.DATABASE_URL, process.env.POSTGRES_URL, process.env.DATABASE_URL_UNPOOLED, process.env.POSTGRES_URL_NON_POOLING,
  ...Object.keys(process.env).filter((k) => /(_URL|DATABASE_URL)$/.test(k)).sort().map((k) => process.env[k])].find(plain) || "";
if (!process.env.DATABASE_URL) {
  console.error("[aoun-build] DATABASE_URL is missing — add a Postgres database (Vercel → Storage → Prisma Postgres or Neon) and redeploy.");
  process.exit(1);
}
process.env.DEMO_MODE ??= "true";
process.env.OTP_FIXED_CODE ??= "123456";

const direct = [process.env.DATABASE_URL_UNPOOLED, process.env.POSTGRES_URL_NON_POOLING].find(plain) || process.env.DATABASE_URL;
const client = new pg.Client({ connectionString: direct });
await client.connect();

// 1) migrations
await client.query(`CREATE TABLE IF NOT EXISTS "_taree_migrations" (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
const applied = new Set((await client.query(`SELECT name FROM "_taree_migrations"`)).rows.map((r) => r.name));
const dir = path.join(ROOT, "prisma", "migrations");
for (const m of fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, "migration.sql"))).sort()) {
  if (applied.has(m)) continue;
  log("applying migration", m);
  await client.query("BEGIN");
  try {
    await client.query(fs.readFileSync(path.join(dir, m, "migration.sql"), "utf8"));
    await client.query(`INSERT INTO "_taree_migrations"(name) VALUES ($1)`, [m]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}

// 2) secrets
for (const n of ["STORAGE_ENCRYPTION_KEY", "SECRETS_ENCRYPTION_KEY", "IDENTITY_PEPPER"]) {
  if (process.env[n]) continue;
  await client.query(`INSERT INTO "AppSecret"("name","value") VALUES ($1,$2) ON CONFLICT ("name") DO NOTHING`, [n, crypto.randomBytes(32).toString("base64")]);
  process.env[n] = (await client.query(`SELECT "value" FROM "AppSecret" WHERE "name" = $1`, [n])).rows[0].value;
}

// 2b) One-time copy of another Aoun database (e.g. the previous site) into this one: set the
//     environment variable IMPORT_FROM_DATABASE_URL to that database's postgres:// URL and redeploy.
//     Runs once per source (remembered in "_aoun_imports"); the source is only read, never changed.
const want = fs.existsSync(path.join(ROOT, "prisma", "seed-version")) ? fs.readFileSync(path.join(ROOT, "prisma", "seed-version"), "utf8").trim() : "1";
{
  const src = (process.env.IMPORT_FROM_DATABASE_URL || "").trim().replace(/^[A-Z_]+=/, "").replace(/^["']|["']$/g, "");
  if (src && !plain(src)) log("IMPORT_FROM_DATABASE_URL must start with postgres:// — skipped");
  else if (src) {
    const tag = crypto.createHash("sha256").update(src).digest("hex").slice(0, 16);
    await client.query(`CREATE TABLE IF NOT EXISTS "_aoun_imports" (tag text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())`);
    if ((await client.query(`SELECT 1 FROM "_aoun_imports" WHERE tag = $1`, [tag])).rowCount) log("data already imported from that database");
    else {
      log("copying data from the other Aoun database…");
      const { copyDatabase } = await import("./import-online.mjs");
      const secrets = await copyDatabase({ srcUrl: src, dstUrl: direct, log });
      // The copied files and IDs are encrypted with the source's keys: use those from now on.
      for (const s of secrets) {
        if (!["STORAGE_ENCRYPTION_KEY", "SECRETS_ENCRYPTION_KEY", "IDENTITY_PEPPER"].includes(s.name)) continue;
        await client.query(`INSERT INTO "AppSecret"("name","value") VALUES ($1,$2) ON CONFLICT ("name") DO UPDATE SET "value" = EXCLUDED."value"`, [s.name, s.value]);
        process.env[s.name] = s.value;
      }
      // Don't let the demo seed run over the copied data.
      await client.query(`INSERT INTO "AppSecret"("name","value") VALUES ('SEED_VERSION',$1) ON CONFLICT ("name") DO UPDATE SET "value" = EXCLUDED."value"`, [want]);
      await client.query(`INSERT INTO "_aoun_imports"(tag) VALUES ($1)`, [tag]);
      log("data copied ✓ — you can now remove IMPORT_FROM_DATABASE_URL");
    }
  }
}
const hospitals = (await client.query(`SELECT count(*)::int AS n FROM "Hospital"`)).rows[0].n;
const users = (await client.query(`SELECT count(*)::int AS n FROM "User"`)).rows[0].n;
const have = (await client.query(`SELECT "value" FROM "AppSecret" WHERE "name" = 'SEED_VERSION'`)).rows[0]?.value;
await client.end();
// Demo data is loaded only into an EMPTY database. It replaces everything, so it never runs over data
// that is already here (patients, imaging, changed passwords) — even when prisma/seed-version changes —
// unless the environment variable ALLOW_RESEED is set to "yes" for that one deploy.
const allowReseed = (process.env.ALLOW_RESEED || "").trim().toLowerCase() === "yes";
if (users && (!hospitals || have !== want) && !allowReseed) {
  log(`existing data kept — demo data not reloaded (version ${have ?? "?"} → ${want}); set ALLOW_RESEED=yes for one deploy to wipe and reload it`);
} else if (!users || allowReseed && (!hospitals || have !== want)) {
  log("loading demo data (version", want + ")");
  run(process.execPath, [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "prisma/seed.ts"], { AOUN_CLOUD_SEED: "yes" });
  const c2 = new pg.Client({ connectionString: direct });
  await c2.connect();
  await c2.query(`INSERT INTO "AppSecret"("name","value") VALUES ('SEED_VERSION',$1) ON CONFLICT ("name") DO UPDATE SET "value" = EXCLUDED."value"`, [want]);
  await c2.end();
} else log("demo data already loaded");
// Hospitals across Saudi Arabia and one doctor account per hospital (both skip what already exists).
run(process.execPath, [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "prisma/add-hospitals.ts"]);
run(process.execPath, [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "prisma/add-doctors.ts"]);

// 4) build
run(process.execPath, [path.join(ROOT, "node_modules/prisma/build/index.js"), "generate"]);
// Prisma marks schema.prisma for serverless file tracing but not its query compiler (.wasm): add the same marker,
// otherwise Vercel functions fail with "ENOENT … query_compiler_bg.wasm".
{
  const idx = path.join(ROOT, "node_modules/.prisma/client/index.js");
  const mark = 'path.join(process.cwd(), "node_modules/.prisma/client/query_compiler_bg.wasm")';
  if (fs.existsSync(idx) && !fs.readFileSync(idx, "utf8").includes(mark)) {
    fs.appendFileSync(idx, `\npath.join(__dirname, "query_compiler_bg.wasm");\n${mark}\n`);
    log("marked the Prisma query compiler for bundling");
  }
}
run(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "build"]);
