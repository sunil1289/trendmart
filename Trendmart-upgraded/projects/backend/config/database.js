import mysql from 'mysql2/promise'
import './env.js' // loads .env (or .env.test) before the pool reads process.env

export const pool = mysql.createPool({
  host: process.env.DB_HOST ?? 'localhost',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT ?? 3306),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z',
  charset: 'utf8mb4'
})

// Every connection works in UTC so timestamps are consistent whatever the server's time zone is.
pool.pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'")
})
