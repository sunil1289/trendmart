// const MYSQL_STATUS = {
//   ER_DUP_ENTRY: [409, 'A record with the same unique value already exists'],
//   ER_ROW_IS_REFERENCED_2: [409, 'This record is still referenced by other records'],
//   ER_NO_REFERENCED_ROW_2: [400, 'A referenced record does not exist'],
//   ER_CHECK_CONSTRAINT_VIOLATED: [409, 'A value violates a database constraint (for example insufficient stock)'],
//   ER_DATA_TOO_LONG: [400, 'A value is too long']
// }

// import { HttpError } from '../lib/http.js'

// // Express recognises error middleware by its 4-argument signature.
// // eslint-disable-next-line no-unused-vars
// export const errorHandler = (err, req, res, next) => {
//   if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
//     return res.status(400).json({
//       message: 'Invalid JSON',
//       errors: [{ message: 'The provided JSON is not valid. Please check your request body.' }]
//     })
//   }

//   if (err?.code === 'LIMIT_FILE_SIZE' || err?.code === 'LIMIT_UNEXPECTED_FILE' || err?.name === 'MulterError') {
//     return res.status(400).json({ message: err.message, errors: [{ message: err.message }] })
//   }

//   if (err?.code && MYSQL_STATUS[err.code]) {
//     const [status, message] = MYSQL_STATUS[err.code]
//     return res.status(status).json({ message, errors: [{ message }] })
//   }

//   const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500
//   // Deliberate HttpErrors (e.g. 502 gateway down, 503 gateway not configured) carry a safe, useful message.
//   if (status >= 500 && !(err instanceof HttpError)) {
//     console.error('[error]', err)
//     return res.status(status).json({
//       message: 'Internal server error',
//       errors: [{ message: 'Please try again later' }]
//     })
//   }

//   return res.status(status).json({
//     message: err.message,
//     errors: err.errors ?? [{ message: err.message }],
//     ...(err.details ? { details: err.details } : {})
//   })
// }

// export const notFoundHandler = (req, res) => {
//   res.status(404).json({ message: 'Route not found' })
// }
const MYSQL_STATUS = {
  ER_DUP_ENTRY: [409, "A record with the same unique value already exists"],
  ER_ROW_IS_REFERENCED_2: [
    409,
    "This record is still referenced by other records",
  ],
  ER_NO_REFERENCED_ROW_2: [400, "A referenced record does not exist"],
  ER_CHECK_CONSTRAINT_VIOLATED: [
    409,
    "A value violates a database constraint (for example insufficient stock)",
  ],
  ER_DATA_TOO_LONG: [400, "A value is too long"],
};

import { HttpError } from "../lib/http.js";

// Express recognises error middleware by its 4-argument signature.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      message: "Invalid JSON",
      errors: [
        {
          message:
            "The provided JSON is not valid. Please check your request body.",
        },
      ],
    });
  }

  if (
    err?.code === "LIMIT_FILE_SIZE" ||
    err?.code === "LIMIT_UNEXPECTED_FILE" ||
    err?.name === "MulterError"
  ) {
    return res
      .status(400)
      .json({ message: err.message, errors: [{ message: err.message }] });
  }

  if (err?.code && MYSQL_STATUS[err.code]) {
    const [status, message] = MYSQL_STATUS[err.code];
    return res.status(status).json({ message, errors: [{ message }] });
  }

  const status =
    err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  // Deliberate HttpErrors (e.g. 502 gateway down, 503 gateway not configured) carry a safe, useful message.
  if (status >= 500 && !(err instanceof HttpError)) {
    console.error("[error]", err);
    return res.status(status).json({
      message: "Internal server error",
      errors: [{ message: "Please try again later" }],
    });
  }

  return res.status(status).json({
    message: err.message,
    errors: err.errors ?? [{ message: err.message }],
    ...(err.details ? { details: err.details } : {}),
    ...(err.code && typeof err.code === "string" && err.status
      ? { code: err.code }
      : {}),
    ...(err.attemptsLeft !== undefined
      ? { attemptsLeft: err.attemptsLeft }
      : {}),
    ...(err.retryAfterSeconds !== undefined
      ? { retryAfterSeconds: err.retryAfterSeconds }
      : {}),
  });
};

export const notFoundHandler = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};
