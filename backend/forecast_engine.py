
import os
import json
import joblib
import numpy as np
import pandas as pd

PROJECT_PATH = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

DATA_PATH = os.path.join(PROJECT_PATH, "data")
MODEL_PATH = os.path.join(PROJECT_PATH, "model")

bundle = joblib.load(
    os.path.join(
        MODEL_PATH,
        "agropulse_final_model.pkl"
    )
)

model = bundle["model"]
FEATURES = bundle["features"]
MAPPINGS = bundle["category_mappings"]
HISTORY_WINDOW = bundle["history_window"]
HORIZONS = bundle["forecast_horizons"]
LAG_DAYS = bundle["lag_days"]
ROLLING_WINDOWS = bundle["rolling_windows"]
ML_WEIGHT = bundle["ml_weight"]
BASELINE_METHOD = bundle["baseline_method"]

history_df = pd.read_csv(
    os.path.join(
        DATA_PATH,
        "agropulse_backend_history.csv"
    ),
    parse_dates=["date"]
)

with open(
    os.path.join(DATA_PATH, "agropulse_options.json"),
    encoding="utf-8"
) as file:
    options = json.load(file)

with open(
    os.path.join(
        MODEL_PATH,
        "agropulse_model_metadata.json"
    ),
    encoding="utf-8"
) as file:
    metadata = json.load(file)

groups = {
    key: group.sort_values("date").set_index("date")
    for key, group in history_df.groupby(
        ["item", "market", "type"]
    )
}


# Validate selected vegetable group
def validate_group(item, market, price_type):

    key = (item, market, price_type)

    if key not in groups:
        raise ValueError(
            "Unsupported vegetable, market or price type."
        )

    return key


# Validate historical price inputs
def validate_prices(prices):

    try:
        history = np.asarray(prices, dtype=float)
    except (ValueError, TypeError):
        raise ValueError("Prices must be numeric.")

    if history.shape != (HISTORY_WINDOW,):
        raise ValueError(
            "Exactly 30 daily prices are required."
        )

    if not np.isfinite(history).all():
        raise ValueError("Prices must be finite.")

    if (history <= 0).any():
        raise ValueError("Prices must be greater than zero.")

    return history


# Generate model input features
def build_features(
    prices, prediction_date,
    item, market, price_type
):

    history = validate_prices(prices)

    date = pd.Timestamp(prediction_date)

    row = {
        "item_encoded": MAPPINGS["item"][item],
        "market_encoded": MAPPINGS["market"][market],
        "type_encoded": MAPPINGS["type"][price_type],
        "year": date.year,
        "month": date.month,
        "day": date.day,
        "day_of_week": date.dayofweek,
        "day_of_year": date.dayofyear,
        "week_of_year": int(date.isocalendar().week),
        "quarter": date.quarter,
        "is_weekend": int(date.dayofweek >= 5)
    }

    for lag in LAG_DAYS:
        row[f"lag_{lag}"] = float(history[-lag])

    for window in ROLLING_WINDOWS:

        recent = history[-window:]

        row[f"rolling_mean_{window}"] = float(
            np.mean(recent)
        )

        row[f"rolling_std_{window}"] = float(
            np.std(recent, ddof=1)
        )

    row["price_change_lag1_lag3"] = float(
        history[-1] - history[-3]
    )

    row["price_change_lag1_lag7"] = float(
        history[-1] - history[-7]
    )

    return pd.DataFrame([row], columns=FEATURES)


# Calculate historical baseline
def historical_baseline(history):

    if BASELINE_METHOD == "last_price":
        return float(history[-1])

    if BASELINE_METHOD == "mean_7":
        return float(np.mean(history[-7:]))

    if BASELINE_METHOD == "mean_30":
        return float(np.mean(history[-30:]))

    raise ValueError("Unsupported baseline method.")


# Retrieve historical prices
def get_history(
    item, market, price_type,
    days=30, end_date=None
):

    key = validate_group(item, market, price_type)

    group = groups[key]

    observed = group[group["price"].notna()]

    if observed.empty:
        raise ValueError("Historical prices unavailable.")

    latest_date = observed.index.max()

    end = (
        pd.Timestamp(end_date).normalize()
        if end_date else latest_date
    )

    if pd.isna(end) or end > latest_date:
        raise ValueError(
            "Requested date exceeds available historical data."
        )

    dates = pd.date_range(
        end=end,
        periods=days,
        freq="D"
    )

    selected = group.reindex(dates)

    records = []

    for date, row in selected.iterrows():

        records.append({
            "date": date.strftime("%Y-%m-%d"),
            "price": (
                float(row["price"])
                if pd.notna(row["price"])
                else None
            ),
            "history_price": (
                float(row["history_price"])
                if pd.notna(row["history_price"])
                else None
            ),
            "is_observed": (
                int(row["is_observed"])
                if pd.notna(row["is_observed"])
                else 0
            )
        })

    return {
        "item": item,
        "market": market,
        "price_type": price_type,
        "last_date": end.strftime("%Y-%m-%d"),
        "history": records,
        "live_data": False
    }


# Retrieve automatic forecasting inputs
def get_automatic_inputs(
    item, market, price_type,
    last_date=None
):

    result = get_history(
        item, market, price_type,
        HISTORY_WINDOW, last_date
    )

    prices = [
        row["history_price"]
        for row in result["history"]
    ]

    prices = validate_prices(prices)

    return prices.tolist(), result["last_date"]


# Generate recursive hybrid forecast
def generate_forecast(
    item, market, price_type,
    prices, last_date, days
):

    validate_group(item, market, price_type)

    if days not in HORIZONS:
        raise ValueError(
            "Forecast horizon must be 7, 14 or 30 days."
        )

    history = validate_prices(prices).tolist()

    original_prices = history.copy()

    last_date = pd.Timestamp(last_date).normalize()

    if pd.isna(last_date):
        raise ValueError("Invalid reference date.")

    error_range = bundle["forecast_reliability"][
        str(days)
    ]["p90_absolute_error"]

    forecasts = []

    for day in range(1, days + 1):

        prediction_date = (
            last_date + pd.Timedelta(days=day)
        )

        features = build_features(
            history,
            prediction_date,
            item,
            market,
            price_type
        )

        ml_prediction = float(
            model.predict(features)[0]
        )

        baseline = historical_baseline(history)

        predicted = (
            ML_WEIGHT * ml_prediction
            + (1 - ML_WEIGHT) * baseline
        )

        if not np.isfinite(predicted):
            raise ValueError("Invalid prediction generated.")

        predicted = max(1.0, predicted)

        forecasts.append({
            "date": prediction_date.strftime("%Y-%m-%d"),
            "day": day,
            "predicted_price": round(predicted, 2),
            "lower_estimate": round(
                max(1.0, predicted - error_range), 2
            ),
            "upper_estimate": round(
                predicted + error_range, 2
            )
        })

        history.append(predicted)
        history = history[-HISTORY_WINDOW:]

    predicted_prices = np.array([
        row["predicted_price"]
        for row in forecasts
    ])

    best_index = int(np.argmin(predicted_prices))

    return {
        "item": item,
        "market": market,
        "price_type": price_type,
        "model_name": bundle["model_name"],
        "last_date": last_date.strftime("%Y-%m-%d"),
        "forecast_days": days,
        "forecast": forecasts,
        "last_price": round(original_prices[-1], 2),
        "average_price": round(
            float(predicted_prices.mean()), 2
        ),
        "minimum_price": round(
            float(predicted_prices.min()), 2
        ),
        "maximum_price": round(
            float(predicted_prices.max()), 2
        ),
        "best_purchase_date": forecasts[best_index]["date"],
        "best_purchase_price": forecasts[best_index][
            "predicted_price"
        ],
        "historical_error_range": round(error_range, 2),
        "reliability_message": (
            "Historical error estimates are not "
            "guaranteed future prediction intervals."
        ),
        "live_data": False
    }
