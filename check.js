require("dotenv/config");
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const r = await pool.query(
    `SELECT email, "firstName", "lastName", substring("hashedPassword", 1, 20) as pwd_preview FROM users`,
  );
  console.log("Users:", r.rows);
  await pool.end();
}
main();
