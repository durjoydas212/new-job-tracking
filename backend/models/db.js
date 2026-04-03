const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "../../backend/database.db"));

// USERS TABLE
db.prepare(
  `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    phone TEXT UNIQUE
  )
`,
).run();

// JOBS TABLE
db.prepare(
  `
  CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_number TEXT,
    status TEXT,
    notes TEXT,
    data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`,
).run();

module.exports = db;
