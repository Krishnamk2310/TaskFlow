require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

async function initDb() {
  const sql = fs.readFileSync(path.join(__dirname, "init.sql"), "utf8");
  try {
    console.log("⏳ Running database schema...");
    await pool.query(sql);
    console.log("✅ Database initialized successfully.");
    console.log("👤 Default admin: admin@taskflow.dev / Admin@1234");
  } catch (err) {
    console.error("❌ DB init failed:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDb();
