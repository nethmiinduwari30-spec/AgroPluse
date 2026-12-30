
import { useEffect, useState } from "react";
import axios from "axios";

import {
  Lightbulb,
  TrendingUp,
  TrendingDown,
  Activity,
  Wallet,
  Search,
  Scale,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import "./PriceHistory.css";
import "./MarketInsights.css";

const api = axios.create({
  baseURL: (
    import.meta.env.VITE_API_URL || ""
  ).replace(/\/+$/, ""),
  timeout: 30000,
  headers: {
    "ngrok-skip-browser-warning": "true",
  },
});

const money = (value) =>
  value == null
    ? "Unavailable"
    : `LKR ${Number(value).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

function calculateStatistics(records) {
  const observed = records
    .filter(
      (r) =>
        (r.is_observed === true || r.is_observed === 1) &&
        r.price != null &&
        Number.isFinite(Number(r.price)) &&
        Number(r.price) > 0
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!observed.length) return null;

  const prices = observed.map((r) => Number(r.price));

  const average =
    prices.reduce((sum, p) => sum + p, 0) /
    prices.length;

  const variance =
    prices.reduce(
      (sum, p) => sum + (p - average) ** 2,
      0
    ) / prices.length;

  const volatility =
    (Math.sqrt(variance) / average) * 100;

  const first = prices[0];
  const latest = prices[prices.length - 1];

  const change =
    prices.length >= 2
      ? ((latest - first) / first) * 100
      : null;

  return {
    average,
    minimum: Math.min(...prices),
    maximum: Math.max(...prices),
    latest,
    volatility,
    change,
    count: prices.length,
    total: records.length,
    startDate: observed[0].date,
    endDate: observed[observed.length - 1].date,
  };
}

export default function MarketInsights() {
  const [groups, setGroups] = useState([]);
  const [item, setItem] = useState("");
  const [market, setMarket] = useState("");
  const [days, setDays] = useState(30);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOptions() {
      try {
        const response = await api.get("/api/options");

        const available =
          response.data.available_groups || [];

        setGroups(available);

        if (available.length) {
          setItem(available[0].item);
          setMarket(available[0].market);
        }
      } catch {
        setError("Unable to load market options.");
      }
    }

    loadOptions();
  }, []);

  const vegetables = [
    ...new Set(groups.map((g) => g.item)),
  ].sort();

  const markets = [
    ...new Set(
      groups
        .filter((g) => g.item === item)
        .map((g) => g.market)
    ),
  ].sort();

  function changeItem(value) {
    setItem(value);

    const first = groups.find(
      (g) => g.item === value
    );

    setMarket(first?.market || "");
  }

  async function generateInsights(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const selectedGroups = groups.filter(
        (g) =>
          g.item === item &&
          g.market === market
      );

      const types = [
        ...new Set(selectedGroups.map((g) => g.type)),
      ];

      const responses = await Promise.all(
        types.map(async (type) => {
          const response = await api.get(
            "/api/history",
            {
              params: {
                item,
                market,
                type,
                days: Number(days),
              },
            }
          );

          return {
            type,
            stats: calculateStatistics(
              response.data.history || []
            ),
          };
        })
      );

      const valid = responses.filter(
        (r) => r.stats !== null
      );

      if (!valid.length) {
        throw new Error(
          "No recorded prices are available."
        );
      }

      setResult({
        item,
        market,
        days,
        data: valid,
      });
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to generate insights."
      );
    } finally {
      setLoading(false);
    }
  }

  const chartData =
    result?.data.map(({ type, stats }) => ({
      type,
      Average: Number(stats.average.toFixed(2)),
      Lowest: stats.minimum,
      Highest: stats.maximum,
    })) || [];

  function trendText(change) {
    if (change == null) return "Insufficient data";
    if (change > 2) return "Increasing";
    if (change < -2) return "Decreasing";
    return "Stable";
  }

  function volatilityText(value) {
    if (value < 10) return "Low";
    if (value < 20) return "Moderate";
    return "High";
  }

  return (
    <div className="ph-page">
      <div className="ph-heading">
        <h1>Market Insights</h1>

        <p>
          Understand vegetable price movements and
          historical market behaviour.
        </p>
      </div>

      <section className="ph-card">
        <h2>Insight Configuration</h2>

        <p className="ph-subtitle">
          Select a vegetable, market and analysis period.
        </p>

        <form onSubmit={generateInsights}>
          <div className="ph-form-grid">
            <div className="ph-field">
              <label>Vegetable</label>

              <select
                value={item}
                onChange={(e) =>
                  changeItem(e.target.value)
                }
                required
              >
                {vegetables.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>

            <div className="ph-field">
              <label>Market</label>

              <select
                value={market}
                onChange={(e) =>
                  setMarket(e.target.value)
                }
                required
              >
                {markets.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>

            <div className="ph-field">
              <label>Analysis Period</label>

              <select
                value={days}
                onChange={(e) =>
                  setDays(Number(e.target.value))
                }
              >
                <option value={30}>Last 30 Days</option>
                <option value={90}>Last 90 Days</option>
                <option value={365}>Last 365 Days</option>
              </select>
            </div>
          </div>

          <button
            className="ph-button"
            disabled={loading || !item || !market}
            type="submit"
          >
            <Search size={19} />

            {loading
              ? "Analysing Prices..."
              : "Generate Market Insights"}
          </button>
        </form>

        {error && (
          <p className="ph-error">{error}</p>
        )}
      </section>

      {!result && !loading && (
        <section className="ph-card ph-empty">
          <Lightbulb size={44} />

          <h3>No insights generated yet</h3>

          <p>
            Select your preferences to analyse
            historical market prices.
          </p>
        </section>
      )}

      {result && (
        <>
          <div className="ph-heading">
            <h2>Market Analysis Results</h2>

            <p>
              {result.item} · {result.market} ·{" "}
              {result.days} Days
            </p>
          </div>

          {result.data.map(({ type, stats }) => (
            <section className="ph-card" key={type}>
              <h2>{type} Market Insights</h2>

              <p className="ph-subtitle">
                {stats.startDate} to {stats.endDate}
                {" · "}
                {stats.count} recorded prices
              </p>

              <div className="mi-stat-grid">
                <div className="mi-stat">
                  <Wallet size={23} />
                  <span>Average Price</span>
                  <h3>{money(stats.average)}</h3>
                  <small>Per kilogram</small>
                </div>

                <div className="mi-stat">
                  {stats.change != null &&
                  stats.change < 0 ? (
                    <TrendingDown size={23} />
                  ) : (
                    <TrendingUp size={23} />
                  )}

                  <span>Historical Price Trend</span>

                  <h3>{trendText(stats.change)}</h3>

                  <small>
                    {stats.change == null
                      ? "Insufficient records"
                      : `${stats.change.toFixed(2)}% change`}
                  </small>
                </div>

                <div className="mi-stat">
                  <Activity size={23} />
                  <span>Price Volatility</span>

                  <h3>
                    {stats.volatility.toFixed(2)}%
                  </h3>

                  <small>
                    {volatilityText(stats.volatility)}
                    {" volatility"}
                  </small>
                </div>

                <div className="mi-stat">
                  <Scale size={23} />
                  <span>Price Range</span>

                  <h3>
                    {money(
                      stats.maximum - stats.minimum
                    )}
                  </h3>

                  <small>Highest minus lowest</small>
                </div>
              </div>
            </section>
          ))}

          <section className="ph-card">
            <h2>Historical Price Comparison</h2>

            <p className="ph-subtitle">
              Compare recorded prices in LKR/kg.
            </p>

            <div className="ph-chart">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e1e5dd"
                  />

                  <XAxis dataKey="type" />
                  <YAxis width={65} />

                  <Tooltip
                    formatter={(value) => money(value)}
                  />

                  <Legend />

                  <Bar
                    dataKey="Average"
                    fill="#1B4332"
                    radius={[5, 5, 0, 0]}
                  />

                  <Bar
                    dataKey="Lowest"
                    fill="#A3B18A"
                    radius={[5, 5, 0, 0]}
                  />

                  <Bar
                    dataKey="Highest"
                    fill="#52796F"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="ph-card">
            <h2>Purchasing Insights</h2>

            <p className="ph-subtitle">
              Insights derived from historical price records.
            </p>

            <div className="mi-insight-grid">
              {result.data.map(({ type, stats }) => (
                <div className="mi-insight" key={type}>
                  <Lightbulb size={25} />

                  <h3>{type} Price Behaviour</h3>

                  <p>
                    {stats.change == null
                      ? "There are insufficient records to determine a price trend."
                      : stats.change < -2
                      ? "Recorded prices decreased during the selected period."
                      : stats.change > 2
                      ? "Recorded prices increased during the selected period."
                      : "The first and latest recorded prices remained relatively stable."}
                  </p>

                  <p>
                    {stats.volatility >= 20
                      ? "Historical prices varied considerably. Allow additional flexibility when planning purchase budgets."
                      : stats.volatility >= 10
                      ? "Historical prices showed moderate variation."
                      : "Historical prices showed relatively low variation."}
                  </p>

                  <small>
                    Latest recorded price:{" "}
                    {money(stats.latest)}/kg
                  </small>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
