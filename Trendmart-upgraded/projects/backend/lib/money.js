// All money is handled as integer paisa (1 NPR = 100 paisa) to avoid floating point drift.
export const toPaisa = (value) => Math.round(Number(value) * 100)

export const fromPaisa = (paisa) => Number((paisa / 100).toFixed(2))

/** DECIMAL columns come back as strings from mysql2. */
export const num = (value) => (value === null || value === undefined ? 0 : Number(value))

/** Gateway-friendly amount string: "1299" when whole, "1299.50" otherwise. */
export const gatewayAmount = (paisa) =>
  paisa % 100 === 0 ? String(paisa / 100) : (paisa / 100).toFixed(2)
