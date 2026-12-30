
import { NavLink } from "react-router-dom";

import {
  Sprout,
  LayoutDashboard,
  TrendingUp,
  Scale,
  ShoppingCart,
  History,
  Lightbulb,
} from "lucide-react";

const links = [
  { path: "/", name: "Dashboard", icon: LayoutDashboard },
  { path: "/forecast", name: "Price Forecast", icon: TrendingUp },
  { path: "/comparison", name: "Market Comparison", icon: Scale },
  { path: "/planner", name: "Purchase Planner", icon: ShoppingCart },
  { path: "/history", name: "Price History", icon: History },
  { path: "/insights", name: "Market Insights", icon: Lightbulb },
];

export default function Sidebar({ connected }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Sprout size={30} />
        </div>

        <div>
          <h2>AgroPulse</h2>
          <span>Smart Price Forecasting</span>
        </div>
      </div>

      <div className="nav-label">WORKSPACE</div>

      <nav className="navigation">
        {links.map(({ path, name, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <Icon size={20} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="connection-status">
          <span
            className={`status-dot ${
              connected ? "online" : "offline"
            }`}
          />

          {connected ? "Backend Connected" : "Backend Offline"}
        </div>

        <small>AgroPulse © 2026</small>
      </div>
    </aside>
  );
}
