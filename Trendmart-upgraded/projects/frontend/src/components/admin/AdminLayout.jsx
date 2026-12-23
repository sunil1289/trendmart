// import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
// import { useEffect, useState } from "react";
// import { useQuery } from "@tanstack/react-query";
// import { adminService } from "../../services/adminService";
// import { Icon, initials } from "../../components/admin/common";
// import "../../css/admin.css";

// const GROUPS = [
//   {
//     title: "Overview",
//     links: [{ to: "/admin", label: "Dashboard", icon: "dashboard", end: true }],
//   },
//   {
//     title: "Catalog",
//     links: [
//       { to: "/admin/products", label: "Products", icon: "box" },
//       { to: "/admin/categories", label: "Categories", icon: "layers" },
//     ],
//   },
//   {
//     title: "Sales",
//     links: [
//       { to: "/admin/orders", label: "Orders", icon: "cart", badge: true },
//       { to: "/admin/payments", label: "Payments", icon: "card" },
//     ],
//   },
//   {
//     title: "People",
//     links: [
//       { to: "/admin/users", label: "Users", icon: "users" },
//       { to: "/admin/account", label: "My account", icon: "shield" },
//     ],
//   },
// ];

// const readCollapsed = () => {
//   try {
//     return window.localStorage.getItem("admin-sidebar") === "collapsed";
//   } catch {
//     return false;
//   }
// };

// export default function AdminLayout() {
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [open, setOpen] = useState(false);
//   const [collapsed, setCollapsed] = useState(readCollapsed);
//   const [query, setQuery] = useState("");

//   const { data } = useQuery({
//     queryKey: ["admin", "me"],
//     queryFn: adminService.me,
//     staleTime: 5 * 60 * 1000,
//   });
//   const { data: dashboard } = useQuery({
//     queryKey: ["admin", "dashboard"],
//     queryFn: adminService.dashboard,
//     staleTime: 30000,
//   });
//   const pending = dashboard?.totals?.pendingOrders || 0;
//   const username = data?.admin?.username || "admin";

//   useEffect(() => {
//     setOpen(false);
//     window.scrollTo({ top: 0 });
//   }, [location.pathname]);

//   useEffect(() => {
//     const onKey = (event) => {
//       if (event.key === "Escape") setOpen(false);
//     };
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, []);

//   const toggleCollapsed = () => {
//     setCollapsed((value) => {
//       const next = !value;
//       try {
//         window.localStorage.setItem(
//           "admin-sidebar",
//           next ? "collapsed" : "expanded",
//         );
//       } catch {
//         return next;
//       }
//       return next;
//     });
//   };

//   const logout = () => {
//     adminService.logout();
//     navigate("/admin/login", { replace: true });
//   };

//   const search = (event) => {
//     event.preventDefault();
//     const term = query.trim();
//     navigate(
//       term
//         ? `/admin/orders?search=${encodeURIComponent(term)}`
//         : "/admin/orders",
//     );
//     setQuery("");
//   };

//   return (
//     <div className={`admin-shell ${collapsed ? "is-collapsed" : ""}`}>
//       {open && <div className="admin-overlay" onClick={() => setOpen(false)} />}

//       <aside
//         className={`admin-sidebar ${open ? "open" : ""}`}
//         aria-label="Admin navigation"
//       >
//         <NavLink to="/admin" end className="admin-brand">
//           <span className="admin-brand-mark">T</span>
//           <span className="admin-brand-text">
//             <strong>TRENDMART</strong>
//             <small>Admin console</small>
//           </span>
//         </NavLink>

//         <nav className="admin-nav">
//           {GROUPS.map((group) => (
//             <div key={group.title} style={{ display: "contents" }}>
//               <div className="admin-nav-group">{group.title}</div>
//               {group.links.map((link) => (
//                 <NavLink
//                   key={link.to}
//                   to={link.to}
//                   end={link.end}
//                   title={link.label}
//                 >
//                   <Icon name={link.icon} size={19} />
//                   <span className="admin-nav-label">{link.label}</span>
//                   {link.badge && pending > 0 && (
//                     <span className="admin-nav-badge">{pending}</span>
//                   )}
//                 </NavLink>
//               ))}
//             </div>
//           ))}
//         </nav>

//         <div className="admin-sidebar-footer">
//           <div className="admin-sidebar-meta">
//             <span className="admin-avatar">{initials(username)}</span>
//             <div>
//               <strong>{username}</strong>
//               <small>Administrator</small>
//             </div>
//           </div>
//           <button
//             type="button"
//             className="admin-logout"
//             onClick={logout}
//             title="Log out"
//           >
//             <Icon name="logout" size={17} />
//             <span className="admin-nav-label">Log out</span>
//           </button>
//         </div>
//       </aside>

//       <div className="admin-main">
//         <header className="admin-topbar">
//           <button
//             type="button"
//             className="admin-icon-btn admin-menu-btn"
//             onClick={() => setOpen(true)}
//             aria-label="Open menu"
//           >
//             <Icon name="menu" />
//           </button>
//           <button
//             type="button"
//             className="admin-icon-btn admin-collapse-btn"
//             onClick={toggleCollapsed}
//             aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
//           >
//             <Icon name="panel" />
//           </button>

//           <form className="admin-search" onSubmit={search} role="search">
//             <Icon name="search" size={16} />
//             <input
//               type="search"
//               value={query}
//               onChange={(e) => setQuery(e.target.value)}
//               placeholder="Search orders by number, customer or phone"
//               aria-label="Search orders"
//             />
//           </form>

//           <div className="admin-topbar-spacer" />

//           <a
//             className="admin-store-link"
//             href="/"
//             target="_blank"
//             rel="noreferrer"
//           >
//             <Icon name="external" size={16} />
//             <span>View store</span>
//           </a>
//           <div className="admin-user-chip">
//             <span className="admin-avatar">{initials(username)}</span>
//             <span>{username}</span>
//           </div>
//         </header>

//         <main className="admin-content" key={location.pathname}>
//           <Outlet />
//         </main>
//       </div>
//     </div>
//   );
// }

import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../../services/adminService";
import { Icon, initials } from "../../components/admin/common";
import "../../css/admin.css";
import "../../css/adminDashboard.css";
import shopLogo from "../../assets/icons/shop.svg";

const GROUPS = [
  {
    title: "Overview",
    links: [{ to: "/admin", label: "Dashboard", icon: "dashboard", end: true }],
  },
  {
    title: "Catalog",
    links: [
      { to: "/admin/products", label: "Products", icon: "box" },
      { to: "/admin/categories", label: "Categories", icon: "layers" },
    ],
  },
  {
    title: "Sales",
    links: [
      { to: "/admin/orders", label: "Orders", icon: "cart", badge: true },
      { to: "/admin/payments", label: "Payments", icon: "card" },
    ],
  },
  {
    title: "People",
    links: [
      { to: "/admin/users", label: "Users", icon: "users" },
      { to: "/admin/account", label: "My account", icon: "shield" },
    ],
  },
];

const readCollapsed = () => {
  try {
    return window.localStorage.getItem("admin-sidebar") === "collapsed";
  } catch {
    return false;
  }
};

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [query, setQuery] = useState("");

  const { data } = useQuery({
    queryKey: ["admin", "me"],
    queryFn: adminService.me,
    staleTime: 5 * 60 * 1000,
  });
  const { data: dashboard } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: adminService.dashboard,
    staleTime: 30000,
  });
  const pending = dashboard?.totals?.pendingOrders || 0;
  const username = data?.admin?.username || "admin";

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(
          "admin-sidebar",
          next ? "collapsed" : "expanded",
        );
      } catch {
        return next;
      }
      return next;
    });
  };

  const logout = () => {
    adminService.logout();
    navigate("/admin/login", { replace: true });
  };

  const search = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(
      term
        ? `/admin/orders?search=${encodeURIComponent(term)}`
        : "/admin/orders",
    );
    setQuery("");
  };

  return (
    <div className={`admin-shell ${collapsed ? "is-collapsed" : ""}`}>
      {open && <div className="admin-overlay" onClick={() => setOpen(false)} />}

      <aside
        className={`admin-sidebar ${open ? "open" : ""}`}
        aria-label="Admin navigation"
      >
        <NavLink to="/admin" end className="admin-brand">
          <span className="admin-brand-logo">
            <img src={shopLogo} alt="TRENDMART" width="240" height="40" />
          </span>
        </NavLink>

        <nav className="admin-nav">
          {GROUPS.map((group) => (
            <div key={group.title} style={{ display: "contents" }}>
              {group.links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  title={link.label}
                >
                  <Icon name={link.icon} size={19} />
                  <span className="admin-nav-label">{link.label}</span>
                  {link.badge && pending > 0 && (
                    <span className="admin-nav-badge">{pending}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            type="button"
            className="admin-logout"
            onClick={logout}
            title="Log out"
          >
            <Icon name="logout" size={17} />
            <span className="admin-nav-label">Log out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-icon-btn admin-menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Icon name="menu" />
          </button>
          <button
            type="button"
            className="admin-icon-btn admin-collapse-btn"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Icon name="panel" />
          </button>

          <form className="admin-search" onSubmit={search} role="search">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search orders"
              aria-label="Search orders"
            />
          </form>

          <div className="admin-topbar-spacer" />

          <a
            className="admin-store-link"
            href="/"
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="external" size={16} />
            <span>View store</span>
          </a>
          <div className="admin-user-chip">
            <span className="admin-avatar">{initials(username)}</span>
            <span>{username}</span>
          </div>
        </header>

        <main className="admin-content" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
