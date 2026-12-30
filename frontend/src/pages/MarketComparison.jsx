
import { useEffect, useState } from "react";


import {
  Scale,
  TrendingDown,
  LoaderCircle,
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

import { getOptions, compareMarkets as requestComparison } from "../services/api";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function MarketComparison() {
  const [options, setOptions] = useState(null);
  const [item, setItem] = useState("Beans");
  const [type, setType] = useState("Retail");
  const [days, setDays] = useState(7);
  const [quantity, setQuantity] = useState(10);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getOptions()
      .then(setOptions)
      .catch(() => {
        setError("Unable to load market options.");
      });
  }, []);

  const groups = options?.eligible_groups || [];

  const availablePairs = groups.filter((group) => {
    const markets = new Set(
      groups
        .filter(
          (g) =>
            g.item === group.item &&
            g.type === group.type
        )
        .map((g) => g.market)
    );

    return markets.size >= 2;
  });

  const items = [
    ...new Set(availablePairs.map((g) => g.item)),
  ];

  const types = [
    ...new Set(
      availablePairs
        .filter((g) => g.item === item)
        .map((g) => g.type)
    ),
  ];

  const changeItem = (value) => {
    setItem(value);

    const group = availablePairs.find(
      (g) => g.item === value
    );

    if (group) setType(group.type);
  };

  const compareMarkets = async (event) => {
    event.preventDefault();

    setError("");
    setResult(null);

    if (
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0
    ) {
      setError("Enter a valid purchase quantity.");
      return;
    }

    try {
      setLoading(true);

      const data = await requestComparison({item, type, days: Number(days), quantity: Number(quantity)});
      setResult(data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const chartData = result
    ? result.comparisons.map((row) => ({
        market: row.market,
        average: row.summary.average_price,
        minimum: row.summary.minimum_price,
      }))
    : [];

  const costs = result
    ? result.comparisons.map(
        (row) =>
          row.purchase_plan.estimated_purchase_cost
      )
    : [];

  const savings = costs.length >= 2
    ? Math.max(...costs) - Math.min(...costs)
    : 0;

  return (
    <div className="page-content">
      <div className="page-intro">
        <h1>Market Comparison</h1>
        
      </div>

      <form
        className="panel"
        onSubmit={compareMarkets}
      >
        <h2>Comparison Configuration</h2>

        <p className="section-description">
          Select a vegetable and purchasing quantity.
        </p>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <fieldset
          className="forecast-fieldset"
          disabled={loading || !options}
        >
          <div className="form-grid">
            <div className="form-field">
              <label>Vegetable</label>
              <select
                value={item}
                onChange={(e) =>
                  changeItem(e.target.value)
                }
              >
                {items.map((value) => (
                  <option key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>Price Type</label>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value)
                }
              >
                {types.map((value) => (
                  <option key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>Forecast Period</label>
              <select
                value={days}
                onChange={(e) =>
                  setDays(Number(e.target.value))
                }
              >
                <option value={7}>7 Days</option>
                <option value={14}>14 Days</option>
                <option value={30}>30 Days</option>
              </select>
            </div>

            <div className="form-field">
              <label>Purchase Quantity (kg)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={quantity}
                onChange={(e) =>
                  setQuantity(e.target.value)
                }
                required
              />
            </div>
          </div>

          <p className="section-description" style={{ marginTop: "20px" }}>
            Based on archived market prices. Transport costs are excluded.
          </p>
        </fieldset>

        <button
          type="submit"
          className="primary-button forecast-button"
          disabled={loading || !options || !items.length}
        >
          {loading ? (
            <>
              <LoaderCircle
                size={19}
                className="spin"
              />
              Comparing Markets...
            </>
          ) : (
            <>
              <Scale size={19} />
              Compare Markets
            </>
          )}
        </button>
      </form>

      {result && (
        <>
          <div className="result-heading">
            <h2>Market Comparison Results</h2>
            <p>
              {result.item} · {result.type} ·{" "}
              {result.days} Days
            </p>
            <p>
              Reference date:{" "}
              {formatDate(result.cutoff_date)}
            </p>
          </div>

          <div className="comparison-recommendation">
            <TrendingDown size={32} />

            <div>
              <p>Suggested Market</p>
              <h2>{result.suggested_market}</h2>
              <p>
                Estimated purchase cost difference:{" "}
                {formatCurrency(savings)}
              </p>
            </div>
          </div>

          <div className="comparison-grid">
            {result.comparisons.map((row) => (
              <div
                className={
                  "panel market-result-card " +
                  (row.market === result.suggested_market
                    ? "recommended-market"
                    : "")
                }
                key={row.market}
              >
                <h2>{row.market}</h2>

                {row.market ===
                  result.suggested_market && (
                  <span className="market-tag">
                    Lowest Estimated Cost
                  </span>
                )}

                <div className="comparison-detail">
                  <span>Average predicted price</span>
                  <strong>
                    {formatCurrency(
                      row.summary.average_price
                    )}/kg
                  </strong>
                </div>

                <div className="comparison-detail">
                  <span>Lowest predicted price</span>
                  <strong>
                    {formatCurrency(
                      row.summary.minimum_price
                    )}/kg
                  </strong>
                </div>

                <div className="comparison-detail">
                  <span>Lowest price date</span>
                  <strong>
                    {formatDate(
                      row.summary.lowest_price_date
                    )}
                  </strong>
                </div>

                <div className="comparison-detail">
                  <span>Price trend</span>
                  <strong>
                    {row.summary.trend}
                  </strong>
                </div>

                <div className="comparison-detail">
                  <span>
                    Estimated cost for{" "}
                    {result.quantity_kg} kg
                  </span>
                  <strong>
                    {formatCurrency(
                      row.purchase_plan
                        .estimated_purchase_cost
                    )}
                  </strong>
                </div>
              </div>
            ))}
          </div>

          <div className="panel">
            <h2>Predicted Price Comparison</h2>

            <p className="section-description">
              Compare average and minimum prices
              in LKR/kg.
            </p>

            <ResponsiveContainer
              width="100%"
              height={350}
            >
              <BarChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                />
                <XAxis dataKey="market" />
                <YAxis />
                <Tooltip
                  formatter={(value) =>
                    formatCurrency(value) + "/kg"
                  }
                />
                <Legend />

                <Bar
                  dataKey="average"
                  name="Average Price"
                  fill="#1B4332"
                  radius={[5, 5, 0, 0]}
                />

                <Bar
                  dataKey="minimum"
                  name="Lowest Price"
                  fill="#A3B18A"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          
          
        </>
      )}
    </div>
  );
}
