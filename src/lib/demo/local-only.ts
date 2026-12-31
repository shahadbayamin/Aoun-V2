import { pickDatabaseUrl } from "../db-url";

const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** True only when the URL clearly points to a database on this computer (anything unclear counts as online). */
export function isLocalDatabaseUrl(url: string): boolean {
  try {
    const u = new URL(url);
    // "?host=" / "?hostaddr=" override the host in the URL, so they must be local too.
    const hosts = [u.hostname, ...u.searchParams.getAll("host"), ...u.searchParams.getAll("hostaddr")];
    return /^postgres(ql)?:$/.test(u.protocol) && hosts.every((h) => LOCAL.has(h.toLowerCase()));
  } catch {
    return false;
  }
}

/**
 * Safety lock: loading the demo data, "npm test" and "npm run db:reset" erase the whole database, so they are
 * refused on any database that is not on this computer. Only the Vercel build may load the demo data online
 * (scripts/cloud-build.mjs sets AOUN_CLOUD_SEED for that one command, after checking that the database is empty).
 */
export function assertWipeAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (env.VERCEL && env.AOUN_CLOUD_SEED === "yes") return;
  const urls = [env.DATABASE_URL, pickDatabaseUrl(env)].filter((u): u is string => !!u);
  if (urls.length && urls.every(isLocalDatabaseUrl)) return;
  throw new Error(
    "تم الإيقاف: هذا الأمر يمسح كل البيانات، وقاعدة البيانات المتصلة ليست على هذا الجهاز. لم يُمسح شيء.\n" +
      "Stopped: this command erases all data and the connected database is not on this computer. Nothing was erased.",
  );
}
