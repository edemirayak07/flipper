// Local demo: no .env, so no message reaches NLPearl; canned replies, data kept in the temp folder.
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

process.env.PORT ||= "3998";
process.env.DATA_DIR ||= join(tmpdir(), "flipper-demo-data") + "/";
process.env.GEOIP_DB ||= fileURLToPath(new URL("../data/dbip-city-lite.mmdb", import.meta.url));
for (const k of ["GENERIC_CHANNEL_ID", "GENERIC_SIGNING_SECRET"]) delete process.env[k];
console.log(`Demo: http://localhost:${process.env.PORT}`);
await import("../server.mjs");
