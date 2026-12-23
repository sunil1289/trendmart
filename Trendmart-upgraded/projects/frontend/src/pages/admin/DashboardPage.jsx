// import { useState } from "react";
// import { Link } from "react-router-dom";
// import { useQuery } from "@tanstack/react-query";
// import { adminService } from "../../services/adminService";
// import {
//   PageHeader,
//   Spinner,
//   Icon,
//   CountUp,
//   EmptyState,
// } from "../../components/admin/common";
// import StatusBadge from "../../components/StatusBadge";
// import { formatDate, formatNPR } from "../../utils/utils";

// const STATUS_COLORS = {
//   pending: "#f59e0b",
//   processing: "#5465ff",
//   shipped: "#0ea5e9",
//   delivered: "#16a34a",
//   cancelled: "#9ca3af",
// };

// const compact = (value) => {
//   if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
//   if (value >= 1000)
//     return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
//   return String(Math.round(value));
// };

// const niceMax = (value) => {
//   if (value <= 0) return 100;
//   const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
//   const step = [1, 2, 2.5, 5, 10].find((s) => value <= s * magnitude) || 10;
//   return step * magnitude;
// };

// const greeting = () => {
//   const hour = new Date().getHours();
//   if (hour < 12) return "Good morning";
//   if (hour < 18) return "Good afternoon";
//   return "Good evening";
// };

// function Sparkline({ values }) {
//   if (values.length < 2) return null;
//   const max = Math.max(1, ...values);
//   const points = values
//     .map((v, i) => `${(i / (values.length - 1)) * 84},${30 - (v / max) * 26}`)
//     .join(" ");
//   return (
//     <svg className="admin-spark" viewBox="0 0 84 32" aria-hidden="true">
//       <polyline points={points} />
//     </svg>
//   );
// }

// function Stat({ label, value, format, hint, to, icon, index, spark }) {
//   const body = (
//     <div className="admin-stat" style={{ "--i": index }}>
//       <div className="admin-stat-top">
//         <span className="admin-stat-icon">
//           <Icon name={icon} size={20} />
//         </span>
//         {spark && <Sparkline values={spark} />}
//       </div>
//       <div className="admin-stat-value">
//         <CountUp value={value} format={format} />
//       </div>
//       <div className="admin-stat-label">{label}</div>
//       {hint && <div className="admin-stat-hint">{hint}</div>}
//     </div>
//   );
//   return to ? (
//     <Link to={to} className="admin-stat-link">
//       {body}
//     </Link>
//   ) : (
//     body
//   );
// }

// function RevenueChart({ days }) {
//   const [active, setActive] = useState(null);
//   const width = 720;
//   const height = 260;
//   const pl = 52;
//   const pr = 16;
//   const pt = 16;
//   const pb = 32;
//   const max = niceMax(Math.max(0, ...days.map((d) => d.revenue)));
//   const count = days.length;
//   const x = (i) => pl + (i * (width - pl - pr)) / Math.max(1, count - 1);
//   const y = (v) => pt + (1 - v / max) * (height - pt - pb);
//   const line = days
//     .map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.revenue)}`)
//     .join(" ");
//   const area = `${line} L${x(count - 1)},${height - pb} L${x(0)},${height - pb} Z`;
//   const ticks = [0, 0.25, 0.5, 0.75, 1];
//   const colWidth = (width - pl - pr) / Math.max(1, count - 1);
//   const current = active === null ? null : days[active];
//   const tipX = current
//     ? Math.min(width - pr - 160, Math.max(pl, x(active) - 80))
//     : 0;

//   return (
//     <div className="admin-chart-wrap">
//       <svg
//         className="admin-chart-svg"
//         viewBox={`0 0 ${width} ${height}`}
//         role="img"
//         aria-label="Paid revenue for the last 14 days"
//       >
//         <defs>
//           <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
//             <stop offset="0%" stopColor="#5465ff" stopOpacity="0.28" />
//             <stop offset="100%" stopColor="#5465ff" stopOpacity="0" />
//           </linearGradient>
//         </defs>
//         {ticks.map((t) => (
//           <g key={t}>
//             <line
//               className="admin-chart-grid"
//               x1={pl}
//               x2={width - pr}
//               y1={y(max * t)}
//               y2={y(max * t)}
//             />
//             <text x={pl - 8} y={y(max * t) + 4} textAnchor="end">
//               {compact(max * t)}
//             </text>
//           </g>
//         ))}
//         <path className="admin-chart-area" d={area} fill="url(#rev-fill)" />
//         <path className="admin-chart-line" d={line} />
//         {days.map((d, i) => (
//           <text key={d.day} x={x(i)} y={height - 10} textAnchor="middle">
//             {i % 2 === 0 || count < 8 ? d.day.slice(8) : ""}
//           </text>
//         ))}
//         {current && (
//           <g>
//             <line
//               className="admin-chart-grid"
//               x1={x(active)}
//               x2={x(active)}
//               y1={pt}
//               y2={height - pb}
//             />
//             <circle
//               cx={x(active)}
//               cy={y(current.revenue)}
//               r="5"
//               fill="#fff"
//               stroke="#5465ff"
//               strokeWidth="3"
//             />
//             <g
//               className="admin-chart-tip"
//               transform={`translate(${tipX}, ${pt})`}
//             >
//               <rect width="160" height="48" rx="10" />
//               <text x="12" y="20">
//                 {current.day}
//               </text>
//               <text x="12" y="38">
//                 {formatNPR(current.revenue)} · {current.orders} orders
//               </text>
//             </g>
//           </g>
//         )}
//         {days.map((d, i) => (
//           <rect
//             key={`hit-${d.day}`}
//             className="admin-chart-hit"
//             x={x(i) - colWidth / 2}
//             y={pt}
//             width={colWidth}
//             height={height - pt - pb}
//             onMouseEnter={() => setActive(i)}
//             onMouseLeave={() => setActive(null)}
//             onClick={() => setActive(i)}
//           />
//         ))}
//       </svg>
//     </div>
//   );
// }

// function StatusDonut({ data }) {
//   const entries = Object.keys(STATUS_COLORS).map((key) => ({
//     key,
//     value: data[key] || 0,
//   }));
//   const total = entries.reduce((sum, e) => sum + e.value, 0);
//   const radius = 60;
//   const circumference = 2 * Math.PI * radius;
//   let offset = 0;
//   return (
//     <div className="admin-donut-wrap">
//       <div className="admin-donut-center">
//         <svg
//           className="admin-donut"
//           viewBox="0 0 160 160"
//           role="img"
//           aria-label="Orders by status"
//         >
//           <circle cx="80" cy="80" r={radius} stroke="#eef0f7" />
//           {total > 0 &&
//             entries.map((e) => {
//               const length = (e.value / total) * circumference;
//               const node = (
//                 <circle
//                   key={e.key}
//                   cx="80"
//                   cy="80"
//                   r={radius}
//                   stroke={STATUS_COLORS[e.key]}
//                   strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`}
//                   strokeDashoffset={-offset}
//                 />
//               );
//               offset += length;
//               return node;
//             })}
//         </svg>
//         <div>
//           <strong>{total}</strong>
//           <small>orders</small>
//         </div>
//       </div>
//       <ul className="admin-legend">
//         {entries.map((e) => (
//           <li key={e.key}>
//             <i style={{ background: STATUS_COLORS[e.key] }} />
//             <span style={{ textTransform: "capitalize" }}>{e.key}</span>
//             <b>{e.value}</b>
//           </li>
//         ))}
//       </ul>
//     </div>
//   );
// }

// export default function DashboardPage() {
//   const { data, isLoading, isError } = useQuery({
//     queryKey: ["admin", "dashboard"],
//     queryFn: adminService.dashboard,
//     refetchInterval: 60000,
//   });
//   const { data: me } = useQuery({
//     queryKey: ["admin", "me"],
//     queryFn: adminService.me,
//     staleTime: 5 * 60 * 1000,
//   });

//   if (isLoading) return <Spinner />;
//   if (isError || !data)
//     return (
//       <div className="alert alert-danger">Could not load the dashboard.</div>
//     );

//   const {
//     totals,
//     ordersByStatus,
//     ordersByPaymentStatus,
//     lowStock,
//     recentOrders,
//     salesLast14Days,
//   } = data;
//   const revenue14 = salesLast14Days.reduce((sum, d) => sum + d.revenue, 0);
//   const orders14 = salesLast14Days.reduce((sum, d) => sum + d.orders, 0);
//   const bestDay = salesLast14Days.reduce(
//     (best, d) => (d.revenue > (best?.revenue ?? -1) ? d : best),
//     null,
//   );
//   const pipelineMax = Math.max(
//     1,
//     ...["pending", "processing", "shipped", "delivered"].map(
//       (s) => ordersByStatus[s] || 0,
//     ),
//   );
//   const paymentMax = Math.max(
//     1,
//     ...["paid", "pending", "failed", "cancelled"].map(
//       (s) => ordersByPaymentStatus[s] || 0,
//     ),
//   );
//   const today = new Date().toLocaleDateString(undefined, {
//     weekday: "long",
//     day: "numeric",
//     month: "long",
//     year: "numeric",
//   });
//   const name = me?.admin?.username;

//   return (
//     <>
//       <PageHeader
//         title={`${greeting()}${name ? `, ${name}` : ""}`}
//         subtitle={`${today} · here is how the store is doing`}
//       >
//         <Link to="/admin/products/new" className="btn btn-dark admin-btn-icon">
//           <Icon name="plus" size={16} /> Add product
//         </Link>
//       </PageHeader>

//       <div className="admin-stats">
//         <Stat
//           index={0}
//           icon="wallet"
//           label="Revenue (paid orders)"
//           value={totals.revenue}
//           format={(n) => formatNPR(n)}
//           hint={`${formatNPR(totals.revenueToday)} today`}
//           spark={salesLast14Days.map((d) => d.revenue)}
//         />
//         <Stat
//           index={1}
//           icon="cart"
//           label="Orders"
//           value={totals.orders}
//           hint={`${totals.pendingOrders} pending`}
//           to="/admin/orders"
//         />
//         <Stat
//           index={2}
//           icon="truck"
//           label="To fulfil"
//           value={totals.ordersToFulfil}
//           hint="Paid, not yet shipped"
//           to="/admin/orders?status=processing"
//         />
//         <Stat
//           index={3}
//           icon="box"
//           label="Products"
//           value={totals.products}
//           hint={`${totals.activeProducts} visible in store`}
//           to="/admin/products"
//         />
//         <Stat
//           index={4}
//           icon="users"
//           label="Customers"
//           value={totals.users}
//           hint={`${totals.activeUsers} active`}
//           to="/admin/users"
//         />
//       </div>

//       <div className="admin-grid-main">
//         <section className="admin-card">
//           <div className="admin-card-head">
//             <h2>Paid revenue, last 14 days</h2>
//           </div>
//           <RevenueChart days={salesLast14Days} />
//           <div className="admin-chart-summary">
//             <div>
//               <small>Total revenue</small>
//               <strong>{formatNPR(revenue14)}</strong>
//             </div>
//             <div>
//               <small>Paid orders</small>
//               <strong>{orders14}</strong>
//             </div>
//             <div>
//               <small>Daily average</small>
//               <strong>
//                 {formatNPR(revenue14 / Math.max(1, salesLast14Days.length))}
//               </strong>
//             </div>
//             <div>
//               <small>Best day</small>
//               <strong>
//                 {bestDay && bestDay.revenue > 0 ? bestDay.day.slice(5) : "—"}
//               </strong>
//             </div>
//           </div>
//         </section>

//         <div className="admin-col">
//           <section className="admin-card">
//             <div className="admin-card-head">
//               <h2>Orders by status</h2>
//               <Link to="/admin/orders">View all</Link>
//             </div>
//             <StatusDonut data={ordersByStatus} />
//           </section>
//           <section className="admin-card">
//             <h2>Quick actions</h2>
//             <div className="admin-actions-grid">
//               <Link to="/admin/products/new" className="admin-action">
//                 <span className="ico">
//                   <Icon name="plus" size={17} />
//                 </span>
//                 New product
//               </Link>
//               <Link
//                 to="/admin/orders?status=processing"
//                 className="admin-action"
//               >
//                 <span className="ico">
//                   <Icon name="truck" size={17} />
//                 </span>
//                 Ship orders
//               </Link>
//               <Link to="/admin/categories" className="admin-action">
//                 <span className="ico">
//                   <Icon name="layers" size={17} />
//                 </span>
//                 Categories
//               </Link>
//               <Link to="/admin/payments" className="admin-action">
//                 <span className="ico">
//                   <Icon name="card" size={17} />
//                 </span>
//                 Payments
//               </Link>
//             </div>
//           </section>
//         </div>
//       </div>

//       <div className="admin-grid-2">
//         <section className="admin-card">
//           <h2>Fulfilment pipeline</h2>
//           <ul className="admin-bars">
//             {["pending", "processing", "shipped", "delivered"].map((status) => {
//               const value = ordersByStatus[status] || 0;
//               return (
//                 <li key={status} className="admin-bar-row">
//                   <span style={{ textTransform: "capitalize" }}>{status}</span>
//                   <div className="admin-bar-track">
//                     <div
//                       className="admin-bar-fill"
//                       style={{ width: `${(value / pipelineMax) * 100}%` }}
//                     />
//                   </div>
//                   <b>{value}</b>
//                 </li>
//               );
//             })}
//           </ul>
//         </section>
//         <section className="admin-card">
//           <h2>Payment status</h2>
//           <ul className="admin-bars">
//             {["paid", "pending", "failed", "cancelled"].map((status) => {
//               const value = ordersByPaymentStatus[status] || 0;
//               const tone =
//                 status === "failed"
//                   ? "danger"
//                   : status === "pending"
//                     ? "warn"
//                     : "";
//               return (
//                 <li key={status} className="admin-bar-row">
//                   <span style={{ textTransform: "capitalize" }}>{status}</span>
//                   <div className="admin-bar-track">
//                     <div
//                       className={`admin-bar-fill ${tone}`}
//                       style={{ width: `${(value / paymentMax) * 100}%` }}
//                     />
//                   </div>
//                   <b>{value}</b>
//                 </li>
//               );
//             })}
//           </ul>
//         </section>
//       </div>

//       <div className="admin-grid-main">
//         <section className="admin-card">
//           <div className="admin-card-head">
//             <h2>Recent orders</h2>
//             <Link to="/admin/orders">All orders</Link>
//           </div>
//           {recentOrders.length === 0 ? (
//             <EmptyState
//               icon="cart"
//               title="No orders yet"
//               text="New orders will appear here as customers check out."
//             />
//           ) : (
//             <div className="admin-table-wrap">
//               <table className="admin-table compact admin-table-stack">
//                 <thead>
//                   <tr>
//                     <th>Order</th>
//                     <th>Customer</th>
//                     <th>Total</th>
//                     <th>Status</th>
//                     <th>Payment</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {recentOrders.map((o, i) => (
//                     <tr key={o.orderId} style={{ "--i": i }}>
//                       <td className="cell-main">
//                         <div>
//                           <Link to={`/admin/orders/${o.orderId}`}>
//                             <strong>{o.orderNumber}</strong>
//                           </Link>
//                           <small>{formatDate(o.createdAt)}</small>
//                         </div>
//                       </td>
//                       <td data-label="Customer">{o.customer}</td>
//                       <td data-label="Total">{formatNPR(o.totalAmount)}</td>
//                       <td data-label="Status">
//                         <StatusBadge status={o.status} />
//                       </td>
//                       <td data-label="Payment">
//                         <StatusBadge status={o.paymentStatus} />
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </section>

//         <section className="admin-card">
//           <div className="admin-card-head">
//             <h2>Low stock</h2>
//             <Link to="/admin/products?status=low_stock">Manage</Link>
//           </div>
//           {lowStock.length === 0 ? (
//             <EmptyState
//               icon="check"
//               title="Everything is well stocked"
//               text="Variants with 5 or fewer units show up here."
//             />
//           ) : (
//             <ul className="admin-bars">
//               {lowStock.map((row) => (
//                 <li key={row.inventoryId}>
//                   <div className="d-flex justify-content-between gap-2 mb-1">
//                     <Link
//                       to={`/admin/products/${row.productId}/edit`}
//                       className="text-decoration-none fw-semibold text-reset"
//                     >
//                       {row.title}
//                     </Link>
//                     <b className={row.stock === 0 ? "text-danger" : ""}>
//                       {row.stock}
//                     </b>
//                   </div>
//                   <div
//                     className="admin-bar-row"
//                     style={{ gridTemplateColumns: "1fr" }}
//                   >
//                     <div className="admin-bar-track">
//                       <div
//                         className={`admin-bar-fill ${row.stock === 0 ? "danger" : "warn"}`}
//                         style={{
//                           width: `${Math.max(4, (row.stock / 5) * 100)}%`,
//                         }}
//                       />
//                     </div>
//                   </div>
//                   <small className="text-muted">
//                     {row.size} / {row.color}
//                   </small>
//                 </li>
//               ))}
//             </ul>
//           )}
//         </section>
//       </div>
//     </>
//   );
// }

import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../../services/adminService";
import {
  PageHeader,
  Spinner,
  Icon,
  CountUp,
  EmptyState,
} from "../../components/admin/common";
import StatusBadge from "../../components/StatusBadge";
import { formatDate, formatNPR } from "../../utils/utils";

const STATUS_COLORS = {
  pending: "#f59e0b",
  processing: "#5465ff",
  shipped: "#0ea5e9",
  delivered: "#16a34a",
  cancelled: "#9ca3af",
};

const compact = (value) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000)
    return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return String(Math.round(value));
};

const niceMax = (value) => {
  if (value <= 0) return 100;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const step = [1, 2, 2.5, 5, 10].find((s) => value <= s * magnitude) || 10;
  return step * magnitude;
};

function Stat({ label, value, format, to, icon, index }) {
  const body = (
    <div className="admin-stat" style={{ "--i": index }}>
      <span className="admin-stat-icon">
        <Icon name={icon} size={18} />
      </span>
      <div>
        <div className="admin-stat-value">
          <CountUp value={value} format={format} />
        </div>
        <div className="admin-stat-label">{label}</div>
      </div>
    </div>
  );
  return to ? (
    <Link to={to} className="admin-stat-link">
      {body}
    </Link>
  ) : (
    body
  );
}

function RevenueChart({ days }) {
  const [active, setActive] = useState(null);
  const width = 720;
  const height = 260;
  const pl = 52;
  const pr = 16;
  const pt = 16;
  const pb = 32;
  const max = niceMax(Math.max(0, ...days.map((d) => d.revenue)));
  const count = days.length;
  const x = (i) => pl + (i * (width - pl - pr)) / Math.max(1, count - 1);
  const y = (v) => pt + (1 - v / max) * (height - pt - pb);
  const line = days
    .map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.revenue)}`)
    .join(" ");
  const area = `${line} L${x(count - 1)},${height - pb} L${x(0)},${height - pb} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const colWidth = (width - pl - pr) / Math.max(1, count - 1);
  const current = active === null ? null : days[active];
  const tipX = current
    ? Math.min(width - pr - 160, Math.max(pl, x(active) - 80))
    : 0;

  return (
    <div className="admin-chart-wrap">
      <svg
        className="admin-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Paid revenue for the last 14 days"
      >
        <defs>
          <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5465ff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#5465ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line
              className="admin-chart-grid"
              x1={pl}
              x2={width - pr}
              y1={y(max * t)}
              y2={y(max * t)}
            />
            <text x={pl - 8} y={y(max * t) + 4} textAnchor="end">
              {compact(max * t)}
            </text>
          </g>
        ))}
        <path className="admin-chart-area" d={area} fill="url(#rev-fill)" />
        <path className="admin-chart-line" d={line} />
        {days.map((d, i) => (
          <text key={d.day} x={x(i)} y={height - 10} textAnchor="middle">
            {i % 2 === 0 || count < 8 ? d.day.slice(8) : ""}
          </text>
        ))}
        {current && (
          <g>
            <line
              className="admin-chart-grid"
              x1={x(active)}
              x2={x(active)}
              y1={pt}
              y2={height - pb}
            />
            <circle
              cx={x(active)}
              cy={y(current.revenue)}
              r="5"
              fill="#fff"
              stroke="#5465ff"
              strokeWidth="3"
            />
            <g
              className="admin-chart-tip"
              transform={`translate(${tipX}, ${pt})`}
            >
              <rect width="160" height="48" rx="10" />
              <text x="12" y="20">
                {current.day}
              </text>
              <text x="12" y="38">
                {formatNPR(current.revenue)} · {current.orders} orders
              </text>
            </g>
          </g>
        )}
        {days.map((d, i) => (
          <rect
            key={`hit-${d.day}`}
            className="admin-chart-hit"
            x={x(i) - colWidth / 2}
            y={pt}
            width={colWidth}
            height={height - pt - pb}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onClick={() => setActive(i)}
          />
        ))}
      </svg>
    </div>
  );
}

function StatusDonut({ data }) {
  const entries = Object.keys(STATUS_COLORS).map((key) => ({
    key,
    value: data[key] || 0,
  }));
  const total = entries.reduce((sum, e) => sum + e.value, 0);
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="admin-donut-wrap">
      <div className="admin-donut-center">
        <svg
          className="admin-donut"
          viewBox="0 0 160 160"
          role="img"
          aria-label="Orders by status"
        >
          <circle cx="80" cy="80" r={radius} stroke="#eef0f7" />
          {total > 0 &&
            entries.map((e) => {
              const length = (e.value / total) * circumference;
              const node = (
                <circle
                  key={e.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  stroke={STATUS_COLORS[e.key]}
                  strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return node;
            })}
        </svg>
        <div>
          <strong>{total}</strong>
          <small>orders</small>
        </div>
      </div>
      <ul className="admin-legend">
        {entries.map((e) => (
          <li key={e.key}>
            <i style={{ background: STATUS_COLORS[e.key] }} />
            <span style={{ textTransform: "capitalize" }}>{e.key}</span>
            <b>{e.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: adminService.dashboard,
    refetchInterval: 60000,
  });
  if (isLoading) return <Spinner />;
  if (isError || !data)
    return (
      <div className="alert alert-danger">Could not load the dashboard.</div>
    );

  const {
    totals,
    ordersByStatus,
    ordersByPaymentStatus,
    lowStock,
    recentOrders,
    salesLast14Days,
  } = data;
  const revenue14 = salesLast14Days.reduce((sum, d) => sum + d.revenue, 0);
  const orders14 = salesLast14Days.reduce((sum, d) => sum + d.orders, 0);
  const paymentMax = Math.max(
    1,
    ...["paid", "pending", "failed", "cancelled"].map(
      (s) => ordersByPaymentStatus[s] || 0,
    ),
  );
  return (
    <>
      <PageHeader title="Dashboard">
        <Link to="/admin/products/new" className="btn btn-dark admin-btn-icon">
          <Icon name="plus" size={16} /> Add product
        </Link>
      </PageHeader>

      <div className="admin-stats">
        <Stat
          index={0}
          icon="wallet"
          label="Revenue"
          value={totals.revenue}
          format={(n) => formatNPR(n)}
        />
        <Stat
          index={1}
          icon="cart"
          label="Orders"
          value={totals.orders}
          to="/admin/orders"
        />
        <Stat
          index={2}
          icon="truck"
          label="To fulfil"
          value={totals.ordersToFulfil}
          to="/admin/orders?status=processing"
        />
        <Stat
          index={3}
          icon="box"
          label="Products"
          value={totals.products}
          to="/admin/products"
        />
        <Stat
          index={4}
          icon="users"
          label="Customers"
          value={totals.users}
          to="/admin/users"
        />
      </div>

      <div className="admin-grid-main">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Revenue, last 14 days</h2>
          </div>
          <RevenueChart days={salesLast14Days} />
          <div className="admin-chart-summary">
            <div>
              <small>Total</small>
              <strong>{formatNPR(revenue14)}</strong>
            </div>
            <div>
              <small>Paid orders</small>
              <strong>{orders14}</strong>
            </div>
          </div>
        </section>

        <div className="admin-col">
          <section className="admin-card">
            <div className="admin-card-head">
              <h2>Order status</h2>
              <Link to="/admin/orders">View all</Link>
            </div>
            <StatusDonut data={ordersByStatus} />
          </section>
          <section className="admin-card">
            <h2>Payment status</h2>
            <ul className="admin-bars">
              {["paid", "pending", "failed", "cancelled"].map((status) => {
                const value = ordersByPaymentStatus[status] || 0;
                const tone =
                  status === "failed"
                    ? "danger"
                    : status === "pending"
                      ? "warn"
                      : "";
                return (
                  <li key={status} className="admin-bar-row">
                    <span style={{ textTransform: "capitalize" }}>
                      {status}
                    </span>
                    <div className="admin-bar-track">
                      <div
                        className={`admin-bar-fill ${tone}`}
                        style={{ width: `${(value / paymentMax) * 100}%` }}
                      />
                    </div>
                    <b>{value}</b>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <div className="admin-grid-main">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Recent orders</h2>
            <Link to="/admin/orders">All orders</Link>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState icon="cart" title="No orders yet" />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table compact admin-table-stack">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o, i) => (
                    <tr key={o.orderId} style={{ "--i": i }}>
                      <td className="cell-main">
                        <div>
                          <Link to={`/admin/orders/${o.orderId}`}>
                            <strong>{o.orderNumber}</strong>
                          </Link>
                          <small>{formatDate(o.createdAt)}</small>
                        </div>
                      </td>
                      <td data-label="Customer">{o.customer}</td>
                      <td data-label="Total">{formatNPR(o.totalAmount)}</td>
                      <td data-label="Status">
                        <StatusBadge status={o.status} />
                      </td>
                      <td data-label="Payment">
                        <StatusBadge status={o.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Low stock</h2>
            <Link to="/admin/products?status=low_stock">Manage</Link>
          </div>
          {lowStock.length === 0 ? (
            <EmptyState icon="check" title="Stock is fine" />
          ) : (
            <ul className="admin-bars">
              {lowStock.map((row) => (
                <li key={row.inventoryId}>
                  <div className="d-flex justify-content-between gap-2 mb-1">
                    <Link
                      to={`/admin/products/${row.productId}/edit`}
                      className="text-decoration-none fw-semibold text-reset"
                    >
                      {row.title}
                    </Link>
                    <b className={row.stock === 0 ? "text-danger" : ""}>
                      {row.stock}
                    </b>
                  </div>
                  <div
                    className="admin-bar-row"
                    style={{ gridTemplateColumns: "1fr" }}
                  >
                    <div className="admin-bar-track">
                      <div
                        className={`admin-bar-fill ${row.stock === 0 ? "danger" : "warn"}`}
                        style={{
                          width: `${Math.max(4, (row.stock / 5) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <small className="text-muted">
                    {row.size} / {row.color}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
