
import { CalendarDays, Leaf } from "lucide-react";
import { useLocation } from "react-router-dom";

const titles = {
  "/": "Dashboard",
  "/forecast": "Price Forecast",
  "/comparison": "Market Comparison",
  "/planner": "Purchase Planner",
  "/history": "Price History",
  "/insights": "Market Insights",
};

export default function Header() {
  const location = useLocation();

  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Colombo",
  });

  return (
    <header className="top-header">
      <div>
        <h2>{titles[location.pathname] || "AgroPulse"}</h2>
        <p>Smart vegetable purchasing decisions</p>
      </div>

      <div className="header-right">
        <div className="header-date">
          <CalendarDays size={18} />
          <span>{today}</span>
        </div>

        <div className="profile-icon">
          <Leaf size={22} />
        </div>
      </div>
    </header>
  );
}
