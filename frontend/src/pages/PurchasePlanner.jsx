
import { useEffect, useState } from "react";

import {
  ShoppingCart,
  CalendarDays,
  Wallet,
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
  Cell,
} from "recharts";

import {
  getOptions,
  generatePurchasePlan,
} from "../services/api";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function PurchasePlanner() {
  const [options, setOptions] = useState(null);

  const [item, setItem] = useState("Beans");
  const [market, setMarket] = useState("Dambulla");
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
        setError("Unable to load vegetable options.");
      });
  }, []);

  const groups = options?.eligible_groups || [];

  const items = [
    ...new Set(groups.map((g) => g.item)),
  ];

  const markets = [
    ...new Set(
      groups
        .filter((g) => g.item === item)
        .map((g) => g.market)
    ),
  ];

  const types = [
    ...new Set(
      groups
        .filter(
          (g) =>
            g.item === item &&
            g.market === market
        )
        .map((g) => g.type)
    ),
  ];

  const changeItem = (value) => {
    setItem(value);

    const group = groups.find(
      (g) => g.item === value
    );

    if (group) {
      setMarket(group.market);
      setType(group.type);
    }

    setResult(null);
  };

  const changeMarket = (value) => {
    setMarket(value);

    const group = groups.find(
      (g) =>
        g.item === item &&
        g.market === value
    );

    if (group) {
      setType(group.type);
    }

    setResult(null);
  };

  const handleSubmit = async (event) => {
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

      const response = await generatePurchasePlan({
        item,
        market,
        type,
        days: Number(days),
        quantity: Number(quantity),
      });

      const data = response?.data || response;

      if (!data.success || !data.purchase_plan) {
        throw new Error(
          data.error || "Purchase planning failed."
        );
      }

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

  const plan = result?.purchase_plan;

  const chartData = plan
    ? [
        {
          name: "Reference Cost",
          cost: Number(plan.reference_purchase_cost),
        },
        {
          name: "Estimated Cost",
          cost: Number(plan.estimated_purchase_cost),
        },
      ]
    : [];

  const savingsPercentage =
    plan && Number(plan.reference_purchase_cost) > 0
      ? (
          Number(plan.potential_savings) /
          Number(plan.reference_purchase_cost) *
          100
        ).toFixed(2)
      : "0.00";

  return (
    <div className="page-content">

      <div className="page-intro">
        <h1>Purchase Planner</h1>

        
      </div>

      <form
        className="panel"
        onSubmit={handleSubmit}
      >
        <h2>Purchase Configuration</h2>

        <p className="section-description">
          Select a vegetable, market and required quantity.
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
              <label>Market</label>

              <select
                value={market}
                onChange={(e) =>
                  changeMarket(e.target.value)
                }
              >
                {markets.map((value) => (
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
                onChange={(e) => {
                  setType(e.target.value);
                  setResult(null);
                }}
              >
                {types.map((value) => (
                  <option key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>Planning Period</label>

              <select
                value={days}
                onChange={(e) => {
                  setDays(Number(e.target.value));
                  setResult(null);
                }}
              >
                <option value={7}>
                  Next 7 Days
                </option>

                <option value={14}>
                  Next 14 Days
                </option>

                <option value={30}>
                  Next 30 Days
                </option>
              </select>
            </div>

            <div className="form-field">
              <label>Purchase Quantity (kg)</label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setResult(null);
                }}
                required
              />
            </div>

          </div>

          <p className="section-description" style={{ marginTop: 16 }}>
            Based on archived market prices, not live prices.
          </p>

        </fieldset>

        <button
          type="submit"
          className="primary-button forecast-button"
          disabled={
            loading ||
            !options ||
            !items.length ||
            !types.length
          }
        >
          {loading ? (
            <>
              <LoaderCircle
                size={19}
                className="spin"
              />

              Generating Purchase Plan...
            </>
          ) : (
            <>
              <ShoppingCart size={19} />

              Generate Purchase Plan
            </>
          )}
        </button>
      </form>

      {plan && (
        <>

          <div className="result-heading">
            <h2>Purchase Plan Results</h2>

            <p>
              {result.item} · {result.market} ·{" "}
              {result.type} · {plan.quantity_kg} kg
            </p>

            {result.cutoff_date && (
              <p>
                Reference date:{" "}
                {formatDate(result.cutoff_date)}
              </p>
            )}
          </div>

          <div className="purchase-recommendation">
            <CalendarDays size={38} />

            <div>
              <p>Suggested Purchase Date</p>

              <h2>
                {formatDate(
                  plan.suggested_purchase_date
                )}
              </h2>

              <p>
                {plan.recommendation}
              </p>
            </div>
          </div>

          <div className="purchase-stat-grid">

            <div className="panel purchase-stat">
              <Wallet size={23} />

              <p>Predicted Price per kg</p>

              <h2>
                {formatCurrency(
                  plan.predicted_price_per_kg
                )}
              </h2>
            </div>

            <div className="panel purchase-stat">
              <ShoppingCart size={23} />

              <p>Estimated Purchase Cost</p>

              <h2>
                {formatCurrency(
                  plan.estimated_purchase_cost
                )}
              </h2>
            </div>

            <div className="panel purchase-stat">
              <TrendingDown size={23} />

              <p>Potential Savings</p>

              <h2>
                {formatCurrency(
                  plan.potential_savings
                )}
              </h2>

              <small>
                {savingsPercentage}% of reference cost
              </small>
            </div>

            <div className="panel purchase-stat">
              <Wallet size={23} />

              <p>Reference Purchase Cost</p>

              <h2>
                {formatCurrency(
                  plan.reference_purchase_cost
                )}
              </h2>
            </div>

          </div>

          <div className="panel">
            <h2>Purchase Cost Breakdown</h2>

            <p className="section-description">
              Estimated costs for the selected quantity.
            </p>

            <div className="comparison-detail">
              <span>Required Quantity</span>

              <strong>
                {plan.quantity_kg} kg
              </strong>
            </div>

            <div className="comparison-detail">
              <span>Reference Price per kg</span>

              <strong>
                {formatCurrency(plan.reference_price)}
              </strong>
            </div>

            <div className="comparison-detail">
              <span>Predicted Purchase Price per kg</span>

              <strong>
                {formatCurrency(
                  plan.predicted_price_per_kg
                )}
              </strong>
            </div>

            <div className="comparison-detail">
              <span>Estimated Lower Cost</span>

              <strong>
                {formatCurrency(
                  plan.estimated_lower_cost
                )}
              </strong>
            </div>

            <div className="comparison-detail">
              <span>Estimated Upper Cost</span>

              <strong>
                {formatCurrency(
                  plan.estimated_upper_cost
                )}
              </strong>
            </div>

            <div className="comparison-detail">
              <span>Estimated Purchase Cost</span>

              <strong>
                {formatCurrency(
                  plan.estimated_purchase_cost
                )}
              </strong>
            </div>

          </div>

          <div className="panel">
            <h2>Purchase Cost Comparison</h2>

            <p className="section-description">
              Compare the reference cost with the
              predicted purchasing cost.
            </p>

            <ResponsiveContainer
              width="100%"
              height={320}
            >
              <BarChart data={chartData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis dataKey="name" />

                <YAxis />

                <Tooltip
                  formatter={(value) =>
                    formatCurrency(value)
                  }
                />

                <Bar
                  dataKey="cost"
                  name="Purchase Cost"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={180}
                >
                  <Cell fill="#A3B18A" />
                  <Cell fill="#1B4332" />
                </Bar>

              </BarChart>
            </ResponsiveContainer>
          </div>



        </>
      )}

    </div>
  );
}
