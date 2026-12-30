
import { useEffect, useState } from "react";

import {
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Wallet,
  LoaderCircle,
} from "lucide-react";

import MarketSelector from "../components/MarketSelector";
import ForecastChart from "../components/ForecastChart";
import StatCard from "../components/StatCard";

import {
  getOptions,
  getLatestDate,
  generatePrediction,
} from "../services/api";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

import {
  saveLatestPrediction,
} from "../utils/storage";

export default function PriceForecast() {
  const [options, setOptions] = useState(null);

  const [selection, setSelection] = useState({
    item: "Beans",
    market: "Dambulla",
    type: "Retail",
  });

  const [days, setDays] = useState(7);
  const [mode, setMode] = useState("historical");

  const [latestDate, setLatestDate] = useState("");
  const [manualDate, setManualDate] = useState("");

  const [manualPrices, setManualPrices] = useState(
    Array(30).fill("")
  );

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dateLoading, setDateLoading] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toLocaleDateString(
    "en-CA",
    { timeZone: "Asia/Colombo" }
  );

  useEffect(() => {
    getOptions()
      .then(setOptions)
      .catch(() => {
        setError("Unable to load vegetable options.");
      });
  }, []);

  useEffect(() => {
    let active = true;

    setError("");
    setLatestDate("");
    setDateLoading(true);

    getLatestDate(selection)
      .then((data) => {
        if (active) {
          setLatestDate(data.latest_date);
        }
      })
      .catch(() => {
        if (active) {
          setError("Unable to load the latest date.");
        }
      })
      .finally(() => {
        if (active) setDateLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selection]);

  const updateManualPrice = (index, value) => {
    setManualPrices((previous) =>
      previous.map((price, i) =>
        i === index ? value : price
      )
    );
  };

  const getManualPriceDate = (index) => {
    if (!manualDate) return `Day ${index + 1}`;

    const date = new Date(
      manualDate + "T00:00:00Z"
    );

    date.setUTCDate(
      date.getUTCDate() - (29 - index)
    );

    return formatDate(date.toISOString());
  };

  const handleForecast = async (event) => {
    event.preventDefault();

    setError("");
    setResult(null);

    const payload = {
      ...selection,
      days: Number(days),
    };

    if (mode === "manual") {
      if (!manualDate) {
        setError("Please select the last price date.");
        return;
      }

      const prices = manualPrices.map(Number);

      if (
        manualPrices.some((p) => p.trim() === "") ||
        prices.some(
          (p) => !Number.isFinite(p) || p <= 0
        )
      ) {
        setError(
          "Please enter 30 valid positive daily prices."
        );
        return;
      }

      payload.cutoff_date = manualDate;
      payload.manual_prices = prices;
    } else {
      if (!latestDate) {
        setError("Latest historical date is unavailable.");
        return;
      }

      payload.cutoff_date = latestDate;
    }

    try {
      setLoading(true);

      const data = await generatePrediction(payload);

      if (!data.success) {
        throw new Error(
          data.error || "Prediction failed."
        );
      }

      setResult(data);
      saveLatestPrediction(data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        "Unable to generate forecast."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-intro">
        <h1>Vegetable Price Forecast</h1>

        
      </div>

      <form
        className="panel"
        onSubmit={handleForecast}
      >
        <h2>Forecast Configuration</h2>

        <p className="section-description">
          Select a vegetable, market and forecasting period.
        </p>

        {error && (
          <div className="error-message">{error}</div>
        )}

        <fieldset
          className="forecast-fieldset"
          disabled={loading || !options}
        >
          <MarketSelector
            options={options}
            selection={selection}
            setSelection={setSelection}
          />

          <div className="form-grid">
            <div className="form-field">
              <label>Forecast Period</label>

              <select
                value={days}
                onChange={(e) =>
                  setDays(Number(e.target.value))
                }
              >
                <option value={7}>Next 7 Days</option>
                <option value={14}>Next 14 Days</option>
                <option value={30}>Next 30 Days</option>
              </select>
            </div>

            <div className="form-field">
              <label>Input Method</label>

              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="historical">
                  Historical Data
                </option>

                <option value="manual">
                  Manual Price Input
                </option>
              </select>
            </div>

            <div className="form-field">
              <label>Last Price Date</label>

              {mode === "historical" ? (
                <input
                  type="text"
                  value={
                    dateLoading
                      ? "Loading..."
                      : latestDate || "Unavailable"
                  }
                  readOnly
                />
              ) : (
                <input
                  type="date"
                  value={manualDate}
                  max={today}
                  onChange={(e) =>
                    setManualDate(e.target.value)
                  }
                  required
                />
              )}
            </div>
          </div>

          {mode === "historical" ? (
            <p className="section-description" style={{ marginTop: "12px" }}>
              Based on archived market prices, not live prices.
            </p>
          ) : (
            <div className="manual-input-section">
              <h3>Enter Previous 30 Daily Prices</h3>

              <p>
                Enter consecutive daily prices in LKR/kg
                from the oldest to the most recent day.
              </p>

              <div className="manual-price-grid">
                {manualPrices.map((price, index) => (
                  <div
                    className="form-field"
                    key={index}
                  >
                    <label>
                      {getManualPriceDate(index)}
                    </label>

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="LKR/kg"
                      value={price}
                      onChange={(e) =>
                        updateManualPrice(
                          index,
                          e.target.value
                        )
                      }
                      required
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </fieldset>

        <button
          className="primary-button forecast-button"
          type="submit"
          disabled={
            loading ||
            !options ||
            (mode === "historical" &&
              (dateLoading || !latestDate))
          }
        >
          {loading ? (
            <>
              <LoaderCircle
                className="spin"
                size={19}
              />
              Generating Forecast...
            </>
          ) : (
            <>
              <TrendingUp size={19} />
              Generate Price Forecast
            </>
          )}
        </button>
      </form>

      {result && (
        <>
          <div className="result-heading">
            <h2>Forecast Results</h2>

            <p>
              {result.item} · {result.market} ·{" "}
              {result.type} · {result.days} Days
            </p>

            <p>
              Reference date:{" "}
              {formatDate(result.cutoff_date)}
            </p>
          </div>

          <div className="stats-grid">
            <StatCard
              title="Average Predicted Price"
              value={formatCurrency(
                result.summary.average_price
              )}
              subtitle="Per kilogram"
              icon={Wallet}
            />

            <StatCard
              title="Lowest Predicted Price"
              value={formatCurrency(
                result.summary.minimum_price
              )}
              subtitle="Per kilogram"
              icon={TrendingDown}
            />

            <StatCard
              title="Lowest Price Date"
              value={formatDate(
                result.summary.lowest_price_date
              )}
              subtitle="Estimated lowest-price day"
              icon={CalendarDays}
            />

            <StatCard
              title="Price Trend"
              value={result.summary.trend}
              subtitle={
                result.summary.price_change_percentage +
                "% from reference price"
              }
              icon={TrendingUp}
            />
          </div>

          <div className="panel">
            <div className="panel-heading">
              <div>
                <h2>Predicted Price Trend</h2>

                <p>
                  Daily price forecasts and estimated
                  price ranges in LKR/kg.
                </p>
              </div>
            </div>

            <ForecastChart
              forecast={result.forecast}
            />
          </div>

          <div className="panel">
            <h2>Daily Forecast Details</h2>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Predicted Price</th>
                    <th>Lower Estimate</th>
                    <th>Upper Estimate</th>
                  </tr>
                </thead>

                <tbody>
                  {result.forecast.map((row) => (
                    <tr
                      key={row.date}
                      className={
                        row.date ===
                        result.summary.lowest_price_date
                          ? "best-price-row"
                          : ""
                      }
                    >
                      <td>{formatDate(row.date)}</td>

                      <td>
                        {formatCurrency(
                          row.predicted_price
                        )}
                      </td>

                      <td>
                        {formatCurrency(
                          row.lower_estimate
                        )}
                      </td>

                      <td>
                        {formatCurrency(
                          row.upper_estimate
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

         
        </>
      )}
    </div>
  );
}
