export class HttpError extends Error {
  constructor (status, message, extra = {}) {
    super(message)
    this.status = status
    Object.assign(this, extra)
  }
}

/** Wraps an async express handler so rejected promises reach the error middleware. */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

/** Sends a 422 using the same `errors` shape (zod issues) the frontend already understands. */
export const sendValidationError = (res, zodError) =>
  res.status(422).json({ message: 'Validation failed', errors: zodError.issues })

/** Parses `data` with a zod schema; on failure answers 422 and returns null. */
export const parseOrReply = (schema, data, res) => {
  const result = schema.safeParse(data)
  if (!result.success) {
    sendValidationError(res, result.error)
    return null
  }
  return result.data
}
