import mysql from 'mysql2/promise'
import '../config/env.js'
import { SECTIONS } from '../lib/sections.js'

const connection = await mysql.createConnection({
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'trendmart'
})

try {
  const values = SECTIONS.map((section) => connection.escape(section)).join(', ')
  await connection.query(`ALTER TABLE categories MODIFY gender ENUM(${values}) NOT NULL`)
  console.log('Categories now support the "other" section')
} finally {
  await connection.end()
}