// backend/db.js
import pkg from "pg";
const { Pool } = pkg;

export const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "askle",
  password: "12345678",
  port: 5432,
});

export const query = (text, params) => pool.query(text, params);