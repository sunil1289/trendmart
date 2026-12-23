import { Badge } from 'react-bootstrap'
import { statusLabel, statusVariant } from '../utils/utils'

/** Coloured pill for order status and payment status. */
export default function StatusBadge({ status }) {
  return <Badge bg={statusVariant(status)} className="status-badge">{statusLabel(status)}</Badge>
}
