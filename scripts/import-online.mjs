// One-time import of the ONLINE Aoun database (Vercel / Prisma Postgres) into this local copy.
// Asked for by creating the file .taree-data/import-online. The person pastes the database link
// into a macOS dialog themselves; the link is used once and is not saved anywhere.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const KEYS = ["STORAGE_ENCRYPTION_KEY", "SECRETS_ENCRYPTION_KEY", "IDENTITY_PEPPER"];

function askUrl() {
  const msg = "استيراد آخر البيانات من الموقع أونلاين\\n\\nالصقي رابط قاعدة البيانات من Vercel (DATABASE_URL أو POSTGRES_URL — يبدأ بـ postgres://)\\n\\nPaste the online database URL (postgres://…)";
  try {
    const out = execFileSync("osascript", ["-e", `display dialog "${msg}" default answer "" with hidden answer buttons {"إلغاء / Cancel", "استيراد / Import"} default button 2 with title "عون Aoun"`, "-e", "text returned of result"], { encoding: "utf8" });
    return out.trim();
  } catch {
    return "";
  }
}

function tell(text) {
  try { execFileSync("osascript", ["-e", `display dialog "${text}" with title "عون Aoun" buttons {"OK"} default button 1 with icon caution`]); } catch {}
}

function note(text) {
  try { execFileSync("osascript", ["-e", `display notification "${text}" with title "عون Aoun"`]); } catch {}
}

export function shouldImport(DATA) {
  const req = path.join(DATA, "import-online"), done = path.join(DATA, "imported-online");
  if (!fs.existsSync(req)) return false;
  if (!fs.existsSync(done)) return true;
  return fs.statSync(req).mtimeMs > fs.statSync(done).mtimeMs;
}

export async function importOnline({ DATA, localUrl, log }) {
  let url = process.env.AOUN_IMPORT_URL || "";
  for (let tries = 0; !url && tries < 3; tries++) {
    const got = askUrl();
    if (!got) { log("online import: dialog cancelled or closed"); return null; }
    const clean = got.replace(/^["'\s]+|["'\s]+$/g, "").replace(/^[A-Z_]+=/, "").replace(/^["']|["']$/g, "");
    if (/^postgres(ql)?:\/\//.test(clean)) { url = clean; break; }
    log("online import: wrong link type given:", clean.slice(0, 14).replace(/[^a-z+:/]/gi, "") + "…");
    tell(/^prisma/.test(clean)
      ? "هذا رابط PRISMA_DATABASE_URL. نحتاج DATABASE_URL أو POSTGRES_URL (يبدأ بـ postgres://)."
      : "الرابط لازم يبدأ بـ postgres:// — انسخي DATABASE_URL أو POSTGRES_URL من Vercel.");
  }
  if (!url) return null;
  note("جارٍ استيراد البيانات من الموقع… / Importing online data…");
  const secrets = await copyDatabase({ srcUrl: url, dstUrl: localUrl, log });
  const env = { STORAGE_DRIVER: "db" };
  for (const s of secrets) if (KEYS.includes(s.name)) env[s.name] = s.value;
  fs.writeFileSync(path.join(DATA, "online.env"), Object.entries(env).map(([k, v]) => `${k}="${v}"`).join("\n") + "\n", { mode: 0o600 });
  fs.writeFileSync(path.join(DATA, "imported-online"), new Date().toISOString());
  for (const m of ["hospitals-ksa-v1", "hospitals-ksa-v2", "hospitals-ksa-v3"]) { try { fs.rmSync(path.join(DATA, m), { force: true }); } catch {} }
  note("تم استيراد البيانات ✓ / Online data imported ✓");
  return env;
}

/**
 * Copies every table both databases share (columns they share) from srcUrl into dstUrl, replacing
 * what dstUrl had, in one transaction. Returns the source's encryption keys (AppSecret rows), which
 * are needed to read the copied files and IDs.
 */
export async function copyDatabase({ srcUrl, dstUrl, log }) {
  const { default: pg } = await import("pg");
  const sslFor = (u) => (/@(localhost|127\.0\.0\.1)[:/]/.test(u) ? {} : { ssl: { rejectUnauthorized: false } });
  const src = new pg.Client({ connectionString: srcUrl, ...sslFor(srcUrl), connectionTimeoutMillis: 20000 });
  const dst = new pg.Client({ connectionString: dstUrl, ...sslFor(dstUrl) });
  await src.connect();
  await dst.connect();
  const q = (n) => `"${n.replace(/"/g, '""')}"`;
  const listTables = async (c) => (await c.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND left(table_name,1) <> '_'`)).rows.map((r) => r.table_name);
  const listCols = async (c, t) => (await c.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position`, [t])).rows.map((r) => r.column_name);
  const remote = new Set(await listTables(src));
  let tables = (await listTables(dst)).filter((t) => remote.has(t));
  // Parents before children, so foreign keys hold even where the database user may not switch
  // constraint checks off (hosted Postgres).
  const fks = (await dst.query(`SELECT tc.table_name AS child, ccu.table_name AS parent FROM information_schema.table_constraints tc
    JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'`)).rows.filter((r) => r.child !== r.parent);
  {
    const ordered = [], seen = new Set(), visiting = new Set();
    const visit = (t) => {
      if (seen.has(t) || visiting.has(t)) return;
      visiting.add(t);
      for (const r of fks) if (r.child === t && tables.includes(r.parent)) visit(r.parent);
      visiting.delete(t); seen.add(t); ordered.push(t);
    };
    tables.forEach(visit);
    tables = ordered;
  }
  try {
    await dst.query("BEGIN");
    await dst.query("SAVEPOINT relax");
    try { await dst.query("SET LOCAL session_replication_role = replica"); } catch { await dst.query("ROLLBACK TO SAVEPOINT relax"); }
    await dst.query(`TRUNCATE ${tables.map(q).join(", ")} CASCADE`);
    for (const t of tables) {
      const rc = new Set(await listCols(src, t));
      const cols = (await listCols(dst, t)).filter((c) => rc.has(c));
      const total = (await src.query(`SELECT count(*)::int AS n FROM ${q(t)}`)).rows[0].n;
      const batch = t === "StoredObject" ? 4 : 300;
      for (let off = 0; off < total; off += batch) {
        const { rows } = await src.query(`SELECT ${cols.map(q).join(", ")} FROM ${q(t)} ORDER BY ctid LIMIT ${batch} OFFSET ${off}`);
        if (!rows.length) break;
        const vals = [], ph = [];
        rows.forEach((r, i) => {
          ph.push(`(${cols.map((_, j) => `$${i * cols.length + j + 1}`).join(", ")})`);
          for (const c of cols) { const v = r[c]; vals.push(v !== null && typeof v === "object" && !(v instanceof Date) && !Buffer.isBuffer(v) && !Array.isArray(v) ? JSON.stringify(v) : v); }
        });
        await dst.query(`INSERT INTO ${q(t)} (${cols.map(q).join(", ")}) VALUES ${ph.join(", ")}`, vals);
      }
      log(`imported ${t}: ${total}`);
    }
    await dst.query("COMMIT");
    await dst.query(String.raw`DO $$ DECLARE r record; BEGIN
FOR r IN SELECT c.relname AS seq, t.relname AS tbl, a.attname AS col FROM pg_class c JOIN pg_depend d ON d.objid=c.oid AND d.deptype IN ('a','i') JOIN pg_class t ON t.oid=d.refobjid JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=d.refobjsubid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='S' AND n.nspname='public' LOOP
EXECUTE format('SELECT setval(%L, COALESCE((SELECT MAX(%I) FROM %I), 0) + 1, false)', quote_ident(r.seq), r.col, r.tbl);
END LOOP; END $$;`).catch(() => {});
  } catch (e) {
    await dst.query("ROLLBACK").catch(() => {});
    await src.end().catch(() => {}); await dst.end().catch(() => {});
    throw e;
  }
  const secrets = (await src.query(`SELECT name, value FROM "AppSecret"`).catch(() => ({ rows: [] }))).rows;
  await src.end(); await dst.end();
  return secrets;
}

/** Overrides from a previous import (keys that match the imported data). */
export function loadOnlineEnv(DATA) {
  const f = path.join(DATA, "online.env");
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)="?(.*?)"?$/);
    if (m) process.env[m[1]] = m[2];
  }
}
