
import { useEffect, useState } from "react";
import axios from "axios";

import {
  History,
  Wallet,
  TrendingDown,
  TrendingUp,
  CalendarDays,
  Search,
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

import "./PriceHistory.css";

const API_URL = (
  import.meta.env.VITE_API_URL || ""
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    "ngrok-skip-browser-warning": "true",
  },
});

const formatPrice = (value) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-LK", {
        style: "currency",
        currency: "LKR",
        minimumFractionDigits: 2,
      }).format(value);

const formatDate = (value) =>
  value
    ? new Date(value + "T00:00:00").toLocaleDateString(
        "en-GB",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }
      )
    : "—";

export default function PriceHistory() {
  const [groups, setGroups] = useState([]);
  const [item, setItem] = useState("");
  const [market, setMarket] = useState("");
  const [priceType, setPriceType] = useState("");
  const [days, setDays] = useState(30);

  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] =
    useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const response = await api.get("/api/options");

        const availableGroups =
          response.data.available_groups || [];

        setGroups(availableGroups);

        if (availableGroups.length > 0) {
          const first = availableGroups[0];

          setItem(first.item);
          setMarket(first.market);
          setPriceType(first.type);
        }
      } catch (err) {
        setError(
          "Unable to load vegetable options."
        );
      } finally {
        setOptionsLoading(false);
      }
    };

    loadOptions();
  }, []);

  const vegetables = [
    ...new Set(groups.map((group) => group.item)),
  ].sort();

  const markets = [
    ...new Set(
      groups
        .filter((group) => group.item === item)
        .map((group) => group.market)
    ),
  ].sort();

  const priceTypes = [
    ...new Set(
      groups
        .filter(
          (group) =>
            group.item === item &&
            group.market === market
        )
        .map((group) => group.type)
    ),
  ].sort();

  const handleItemChange = (value) => {
    setItem(value);

    const first = groups.find(
      (group) => group.item === value
    );

    setMarket(first?.market || "");
    setPriceType(first?.type || "");
  };

  const handleMarketChange = (value) => {
    setMarket(value);

    const first = groups.find(
      (group) =>
        group.item === item &&
        group.market === value
    );

    setPriceType(first?.type || "");
  };

  const loadHistory = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");
    setHistory([]);
    setResult(null);

    try {
      const response = await api.get("/api/history", {
        params: {
          item,
          market,
          type: priceType,
          days: Number(days),
        },
      });

      const records = response.data.history;

      if (!Array.isArray(records)) {
        throw new Error("Invalid history response.");
      }

      const cleaned = records
        .map((record) => ({
          date: record.date,
          price:
            (record.is_observed === true || record.is_observed === 1) &&
            record.price != null &&
            Number.isFinite(Number(record.price))
              ? Number(record.price)
              : null,
          is_observed: (record.is_observed === true || record.is_observed === 1),
        }))
        .sort((a, b) =>
          a.date.localeCompare(b.date)
        );

      setHistory(cleaned);

      setResult({
        item,
        market,
        priceType,
        days: Number(days),
      });

      if (cleaned.length === 0) {
        setError(
          "No historical records were found."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to retrieve historical prices."
      );
    } finally {
      setLoading(false);
    }
  };

  const observed = history.filter(
    (record) => record.price !== null
  );

  const prices = observed.map(
    (record) => record.price
  );

  const average =
    prices.length > 0
      ? prices.reduce((sum, price) => sum + price, 0) /
        prices.length
      : null;

  const minimum =
    prices.length > 0 ? Math.min(...prices) : null;

  const maximum =
    prices.length > 0 ? Math.max(...prices) : null;

  const latest =
    observed.length > 0
      ? observed[observed.length - 1]
      : null;

  const statistics = [
    {
      label: "Average Price",
      value: formatPrice(average),
      icon: Wallet,
      description: "Per kilogram",
    },
    {
      label: "Lowest Price",
      value: formatPrice(minimum),
      icon: TrendingDown,
      description: "Per kilogram",
    },
    {
      label: "Highest Price",
      value: formatPrice(maximum),
      icon: TrendingUp,
      description: "Per kilogram",
    },
    {
      label: "Latest Recorded Price",
      value: formatPrice(latest?.price),
      icon: CalendarDays,
      description: formatDate(latest?.date),
    },
  ];

  return (
    <div className="ph-page">
      <div className="ph-heading">
        <h1>Vegetable Price History</h1>
        <p>
          Explore historical vegetable prices and
          market price trends.
        </p>
      </div>

      <section className="ph-card">
        <h2>History Configuration</h2>
        <p className="ph-subtitle">
          Select a vegetable, market and historical period.
        </p>

        <form onSubmit={loadHistory}>
          <div className="ph-form-grid">
            <div className="ph-field">
              <label>Vegetable</label>

              <select
                value={item}
                onChange={(e) =>
                  handleItemChange(e.target.value)
                }
                required
              >
                {vegetables.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="ph-field">
              <label>Market</label>

              <select
                value={market}
                onChange={(e) =>
                  handleMarketChange(e.target.value)
                }
                required
              >
                {markets.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="ph-field">
              <label>Price Type</label>

              <select
                value={priceType}
                onChange={(e) =>
                  setPriceType(e.target.value)
                }
                required
              >
                {priceTypes.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="ph-field">
              <label>History Period</label>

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
            type="submit"
            disabled={
              loading ||
              optionsLoading ||
              !item ||
              !market ||
              !priceType
            }
          >
            <Search size={19} />

            {loading
              ? "Loading History..."
              : "View Price History"}
          </button>
        </form>

        {error && (
          <p className="ph-error">{error}</p>
        )}
      </section>

      {!result && !loading && (
        <section className="ph-card ph-empty">
          <History size={42} />

          <h3>No price history selected</h3>

          <p>
            Select your preferences to view historical
            vegetable prices.
          </p>
        </section>
      )}

      {result && history.length > 0 && (
        <>
          <div className="ph-heading">
            <h2>Historical Price Results</h2>

            <p>
              {result.item} · {result.market} ·{" "}
              {result.priceType} · {result.days} Days
            </p>

            <p>
              {formatDate(history[0]?.date)}
              {" – "}
              {formatDate(
                history[history.length - 1]?.date
              )}
            </p>
          </div>

          <div className="ph-stats-grid">
            {statistics.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  className="ph-stat-card"
                  key={stat.label}
                >
                  <div className="ph-stat-top">
                    <span>{stat.label}</span>

                    <div className="ph-icon">
                      <Icon size={22} />
                    </div>
                  </div>

                  <h2>{stat.value}</h2>

                  <p>{stat.description}</p>
                </div>
              );
            })}
          </div>

          <section className="ph-card">
            <h2>Historical Price Trend</h2>

            <p className="ph-subtitle">
              Recorded vegetable prices in LKR/kg.
            </p>

            <div className="ph-chart">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <LineChart data={history}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e5df"
                  />

                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) =>
                      value.slice(5)
                    }
                    minTickGap={35}
                  />

                  <YAxis width={65} />

                  <Tooltip
                    labelFormatter={formatDate}
                    formatter={(value) => [
                      formatPrice(value) + "/kg",
                      "Recorded Price",
                    ]}
                  />

                  <Line
                    type="linear"
                    dataKey="price"
                    stroke="#1B4332"
                    strokeWidth={2.5}
                    dot={history.length <= 30}
                    activeDot={{ r: 5 }}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <p className="ph-record-count">
              {observed.length} observed price records
              out of {history.length} available dates.
            </p>
          </section>

          <section className="ph-card">
            <h2>Daily Price Records</h2>

            <p className="ph-subtitle">
              Historical prices for the selected period.
            </p>

            <div className="ph-table-wrapper">
              <table className="ph-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Recorded Price (LKR/kg)</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {[...history].reverse().map(
                    (record) => (
                      <tr key={record.date}>
                        <td>
                          {formatDate(record.date)}
                        </td>

                        <td>
                          {formatPrice(record.price)}
                        </td>

                        <td>
                          <span
                            className={
                              record.price !== null
                                ? "ph-status ph-observed"
                                : "ph-status ph-missing"
                            }
                          >
                            {record.price !== null
                              ? "Recorded"
                              : "Unavailable"}
                          </span>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
