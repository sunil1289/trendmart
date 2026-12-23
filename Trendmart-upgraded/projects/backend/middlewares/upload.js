import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { getConfig } from '../config/env.js'
import { HttpError } from '../lib/http.js'

const here = path.dirname(fileURLToPath(import.meta.url))

export const getUploadsRoot = () => path.resolve(getConfig().uploadsDir || path.join(here, '..', 'uploads'))
export const getProductUploadsDir = () => path.join(getUploadsRoot(), 'products')

const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }

/** Verifies the real file signature (the client-sent MIME type can be spoofed). */
const hasImageSignature = (buffer) => {
  if (buffer.length < 12) return false
  const hex = buffer.subarray(0, 4).toString('hex')
  if (hex.startsWith('ffd8ff')) return true // JPEG
  if (hex === '89504e47') return true // PNG
  if (buffer.subarray(0, 4).toString('ascii') === 'GIF8') return true
  return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP'
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = getProductUploadsDir()
    fs.mkdirSync(dir, { recursive: true })
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${EXTENSIONS[file.mimetype]}`)
  }
})

const uploader = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!EXTENSIONS[file.mimetype]) return cb(new HttpError(400, 'Only JPEG, PNG, WebP or GIF images are allowed'))
    cb(null, true)
  }
})

export const uploadProductImages = [
  uploader.array('images', 10),
  (req, res, next) => {
    const files = req.files ?? []
    for (const file of files) {
      const head = Buffer.alloc(12)
      const fd = fs.openSync(file.path, 'r')
      try { fs.readSync(fd, head, 0, 12, 0) } finally { fs.closeSync(fd) }
      if (!hasImageSignature(head)) {
        files.forEach((f) => fs.rmSync(f.path, { force: true }))
        return next(new HttpError(400, `"${file.originalname}" is not a valid image file`))
      }
    }
    next()
  }
]
