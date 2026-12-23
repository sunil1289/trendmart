/**
 * Minimal in-memory rate limiter (per IP) used for login endpoints.
 * Disabled when NODE_ENV=test. For multi-instance production deployments use a shared store.
 */
export const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 20, message = 'Too many attempts, please try again later' } = {}) => {
  const hits = new Map()

  const timer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key)
  }, windowMs)
  timer.unref?.()

  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') return next()
    const key = req.ip
    const now = Date.now()
    const entry = hits.get(key)
    if (!entry || entry.reset <= now) {
      hits.set(key, { count: 1, reset: now + windowMs })
      return next()
    }
    entry.count += 1
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)))
      return res.status(429).json({ message })
    }
    next()
  }
}
