// Imports database/trendmart.sql using the credentials from .env (no mysql CLI needed).
//   npm run db:import
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import "../config/env.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const file =
  process.argv[2] ?? path.join(here, "..", "database", "trendmart.sql");
let sql = fs.readFileSync(file, "utf8");

// Honour DB_NAME from .env (the script ships with "trendmart")
const dbName = process.env.DB_NAME || "trendmart";
sql = sql.replace(/trendmart/g, dbName);

const connection = await mysql.createConnection({
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: true,
});
try {
  await connection.query(sql);
  console.log(`Imported ${path.basename(file)} into database "${dbName}"`);
} finally {
  await connection.end();
}
