
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Sprout,
  MapPin,
  CalendarRange,
  TrendingUp,
  ArrowRight,
  ShoppingCart,
  Scale,
  Info,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

import StatCard from "../components/StatCard";
import { getOptions } from "../services/api";
import { getLatestPrediction } from "../utils/storage";
import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function Dashboard() {
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");

  const [latest] = useState(getLatestPrediction);

  useEffect(() => {
    getOptions()
      .then(setOptions)
      .catch(() => {
        setError("Unable to load market information.");
      });
  }, []);

  return (
    <div className="page-content">
      <section className="welcome-banner">
        <div>
          <span className="eyebrow">
            INTELLIGENT MARKET PLANNING
          </span>

          <h1>Welcome to AgroPulse</h1>

          <p>
            Forecast vegetable prices, compare markets
            and plan your purchases with machine learning.
          </p>

          <Link to="/forecast" className="light-button">
            Generate Forecast
            <ArrowRight size={18} />
          </Link>
        </div>

        <Sprout className="banner-icon" size={125} />
      </section>

      {error && <div className="error-message">{error}</div>}

      <div className="stats-grid">
        <StatCard
          title="Vegetables"
          value={options?.items?.length ?? "—"}
          subtitle="Supported vegetable varieties"
          icon={Sprout}
        />

        <StatCard
          title="Markets"
          value={options?.markets?.length ?? "—"}
          subtitle="Dambulla and Pettah"
          icon={MapPin}
        />

        <StatCard
          title="Forecast Period"
          value="7–30 Days"
          subtitle="Three forecasting horizons"
          icon={CalendarRange}
        />

        <StatCard
          title="Latest Price Trend"
          value={latest?.summary?.trend || "No forecast"}
          subtitle={latest?.item || "Generate a prediction"}
          icon={TrendingUp}
        />
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Latest Price Forecast</h2>
            <p>
              {latest
                ? `${latest.item} · ${latest.market} · ${latest.type}`
                : "Your latest prediction will appear here"}
            </p>
          </div>

          <Link to="/forecast" className="outline-button">
            New Forecast
          </Link>
        </div>

        {latest?.forecast?.length ? (
          <>
            <div className="forecast-summary">
              <div>
                <span>Average predicted price</span>
                <h3>
                  {formatCurrency(latest.summary.average_price)}
                </h3>
              </div>

              <div>
                <span>Lowest predicted price</span>
                <h3>
                  {formatCurrency(latest.summary.minimum_price)}
                </h3>
              </div>

              <div>
                <span>Lowest price date</span>
                <h3>
                  {formatDate(latest.summary.lowest_price_date)}
                </h3>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={latest.forecast}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => value.slice(5)}
                />
                <YAxis />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                />
                <Line
                  type="monotone"
                  dataKey="predicted_price"
                  name="Predicted price"
                  stroke="#1B4332"
                  strokeWidth={3}
                />
              </LineChart>
            </ResponsiveContainer>

            <p className="muted">
              Reference date: {formatDate(latest.cutoff_date)}
              {" · "}
              {latest.input_mode === "manual"
                ? "Manual input"
                : "Historical forecast"}
            </p>
          </>
        ) : (
          <div className="empty-state">
            <TrendingUp size={48} />
            <h3>No forecasts generated yet</h3>
            <p>
              Select a vegetable and generate your first
              price forecast.
            </p>
            <Link to="/forecast" className="primary-button">
              Get Started
            </Link>
          </div>
        )}
      </div>

      <div className="two-column">
        <div className="panel">
          <ShoppingCart size={28} />
          <h2>Purchase Planner</h2>
          <p>
            Estimate purchasing costs and identify
            potentially lower-price dates.
          </p>
          <Link to="/planner" className="text-link">
            Plan your purchase <ArrowRight size={16} />
          </Link>
        </div>

        <div className="panel">
          <Scale size={28} />
          <h2>Market Comparison</h2>
          <p>
            Compare forecasted vegetable prices
            between Dambulla and Pettah.
          </p>
          <Link to="/comparison" className="text-link">
            Compare markets <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      
    </div>
  );
}
