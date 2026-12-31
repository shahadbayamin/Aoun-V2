/** Runs before "npm run db:reset": stops it unless the database is on this computer. */
import "dotenv/config";
import { assertWipeAllowed } from "../src/lib/demo/local-only";

try {
  assertWipeAllowed();
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
