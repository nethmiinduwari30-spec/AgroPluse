
from flask import Flask, request, jsonify
from flask_cors import CORS

import numpy as np
import pandas as pd

import forecast_engine as engine

app = Flask(__name__)

CORS(app)


# Error handling
@app.errorhandler(ValueError)
@app.errorhandler(TypeError)
@app.errorhandler(KeyError)
def handle_input_error(error):

    return jsonify({
        "success": False,
        "error": str(error)
    }), 400


# Read JSON request
def read_payload():

    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):
        raise ValueError("A valid JSON object is required.")

    return payload


# Read selected vegetable group
def read_group(payload):

    item = payload.get("item") or payload.get("vegetable")
    market = payload.get("market")
    price_type = (
        payload.get("price_type")
        or payload.get("type")
        or "Retail"
    )

    if not item or not market:
        raise ValueError(
            "Vegetable and market are required."
        )

    engine.validate_group(item, market, price_type)

    return item, market, price_type


# Prepare prediction request
def process_prediction(payload):

    item, market, price_type = read_group(payload)

    raw_days = payload.get(
        "days",
        payload.get("forecast_days", 7)
    )

    if isinstance(raw_days, bool):
        raise ValueError("Invalid forecast horizon.")

    days = int(raw_days)

    if float(raw_days) != days:
        raise ValueError("Forecast days must be an integer.")

    prices = payload.get(
        "prices",
        payload.get("historical_prices")
    )

    last_date = payload.get("last_date")

    if prices is None:

        prices, last_date = engine.get_automatic_inputs(
            item,
            market,
            price_type,
            last_date
        )

        input_mode = "automatic"

    else:

        if not last_date:
            raise ValueError(
                "Last date is required for manual inputs."
            )

        input_mode = "manual"

    result = engine.generate_forecast(
        item,
        market,
        price_type,
        prices,
        last_date,
        days
    )

    result["input_mode"] = input_mode

    return result


# Root endpoint
@app.route("/")
def home():

    return jsonify({
        "application": "AgroPulse",
        "status": "running",
        "model": engine.bundle["model_name"]
    })


# Backend health
@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "success": True,
        "status": "online",
        "model": engine.bundle["model_name"],
        "model_loaded": True,
        "history_loaded": True,
        "live_data": False
    })


# Application options
@app.route("/api/options", methods=["GET"])
def options():

    return jsonify({
        "success": True,
        **engine.options
    })


# Model metadata
@app.route("/api/metadata", methods=["GET"])
def metadata():

    return jsonify({
        "success": True,
        **engine.metadata
    })


# Historical price records
@app.route("/api/history", methods=["GET"])
def history():

    item, market, price_type = read_group(request.args)

    days = int(request.args.get("days", 30))

    if not 1 <= days <= 365:
        raise ValueError(
            "History days must be between 1 and 365."
        )

    result = engine.get_history(
        item,
        market,
        price_type,
        days,
        request.args.get("end_date")
    )

    return jsonify({
        "success": True,
        **result
    })


# Latest archived prices
@app.route("/api/latest-prices", methods=["GET"])
def latest_prices():

    records = engine.options["latest_group_prices"]

    item = request.args.get("item")

    market = request.args.get("market")

    price_type = request.args.get("price_type")

    filtered = [
        row for row in records
        if (not item or row["item"] == item)
        and (not market or row["market"] == market)
        and (not price_type or row["type"] == price_type)
    ]

    return jsonify({
        "success": True,
        "prices": filtered,
        "dataset_end_date": engine.options[
            "dataset_end_date"
        ],
        "live_data": False
    })


# Price forecasting
@app.route("/api/predict", methods=["POST"])
def predict():

    result = process_prediction(read_payload())

    return jsonify({
        "success": True,
        **result
    })


# Compare markets using the same reference date
@app.route("/api/compare", methods=["POST"])
def compare():

    payload = read_payload()

    item = payload.get("item") or payload.get("vegetable")

    price_type = payload.get(
        "price_type",
        payload.get("type", "Retail")
    )

    days = int(payload.get("days", 7))

    markets = payload.get(
        "markets",
        engine.options["markets"]
    )

    if (
        not isinstance(markets, list)
        or len(set(markets)) < 2
    ):
        raise ValueError(
            "At least two different markets are required."
        )

    latest_dates = []

    for market in markets:

        key = engine.validate_group(
            item, market, price_type
        )

        observed = engine.groups[key]["price"].dropna()

        latest_dates.append(observed.index.max())

    common_date = min(latest_dates)

    if payload.get("last_date"):

        requested_date = pd.Timestamp(
            payload["last_date"]
        ).normalize()

        if requested_date > common_date:
            raise ValueError(
                "Reference date exceeds shared data availability."
            )

        common_date = requested_date

    comparisons = []

    for market in markets:

        prices, last_date = engine.get_automatic_inputs(
            item,
            market,
            price_type,
            common_date
        )

        result = engine.generate_forecast(
            item,
            market,
            price_type,
            prices,
            last_date,
            days
        )

        comparisons.append(result)

    comparisons.sort(
        key=lambda row: row["average_price"]
    )

    return jsonify({
        "success": True,
        "item": item,
        "price_type": price_type,
        "last_date": common_date.strftime("%Y-%m-%d"),
        "forecast_days": days,
        "comparisons": comparisons,
        "recommended_market": comparisons[0]["market"],
        "live_data": False
    })


# Purchasing planning
@app.route("/api/purchase-plan", methods=["POST"])
def purchase_plan():

    payload = read_payload()

    quantity = float(payload.get("quantity", 1))

    if not np.isfinite(quantity) or quantity <= 0:
        raise ValueError(
            "Quantity must be a positive number."
        )

    result = process_prediction(payload)

    estimated_cost = (
        quantity * result["average_price"]
    )

    best_cost = (
        quantity * result["best_purchase_price"]
    )

    reference_cost = (
        quantity * result["last_price"]
    )

    return jsonify({
        "success": True,
        **result,
        "quantity": quantity,
        "quantity_unit": "kg",
        "estimated_cost": round(estimated_cost, 2),
        "best_purchase_cost": round(best_cost, 2),
        "reference_cost": round(reference_cost, 2),
        "potential_savings": round(
            reference_cost - best_cost, 2
        ),
        "currency": "LKR"
    })


# Historical market insights
@app.route("/api/insights", methods=["GET"])
def insights():

    observed = engine.history_df.dropna(
        subset=["price"]
    ).copy()

    end = observed["date"].max()

    start = end - pd.Timedelta(days=29)

    recent = observed[
        observed["date"].between(start, end)
    ]

    summary = (
        recent.groupby(["item", "market", "type"])
        ["price"]
        .agg(["mean", "min", "max", "count"])
        .reset_index()
        .round(2)
    )

    summary = summary.rename(columns={
        "mean": "average_price",
        "min": "minimum_price",
        "max": "maximum_price",
        "count": "observations"
    })

    return jsonify({
        "success": True,
        "start_date": start.strftime("%Y-%m-%d"),
        "end_date": end.strftime("%Y-%m-%d"),
        "insights": summary.to_dict(orient="records"),
        "live_data": False
    })


if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False
    )
