import { API_BASE_URL } from '../config'

export const capitalize = (str) => {
  if (typeof str !== 'string' || str.length === 0) {
    return ''
  }
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/** Nepalese Rupees, e.g. "Rs. 1,299" or "Rs. 1,299.50" (Indian/Nepali digit grouping). */
export const formatNPR = (amount) => {
  const value = Number(amount)
  if (!Number.isFinite(value)) return 'Rs. 0'
  const hasDecimals = Math.round(value * 100) % 100 !== 0
  return 'Rs. ' + value.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  })
}

/** Uploaded images are stored as "/uploads/..." and are served by the API. */
export const imageUrl = (url) => {
  if (!url) return ''
  return url.startsWith('/') ? `${API_BASE_URL}${url}` : url
}

export const formatDate = (value, withTime = false) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-GB', withTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' })
}

export const STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  paid: 'Paid',
  failed: 'Failed'
}

export const statusLabel = (status) => STATUS_LABELS[status] || capitalize(status)

/** Bootstrap colour name for a status badge. */
export const statusVariant = (status) => ({
  pending: 'warning',
  processing: 'info',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'secondary',
  paid: 'success',
  failed: 'danger'
}[status] || 'secondary')

export const apiErrorMessage = (error, fallback = 'Something went wrong') => {
  const data = error?.response?.data
  if (data?.details?.length) return `${data.message}: ${data.details.join('; ')}`
  if (data?.errors?.length && data.errors[0]?.message && (!data.message || data.message === 'Validation failed')) {
    return data.errors.map((e) => e.message).join('. ')
  }
  return data?.message || error?.message || fallback
}
