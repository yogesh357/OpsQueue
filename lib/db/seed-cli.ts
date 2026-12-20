import { createDatabaseHandle } from "@/lib/db";

const handle = createDatabaseHandle();
handle.sqlite.close();
console.log("Database initialized and seeded (if empty).");
