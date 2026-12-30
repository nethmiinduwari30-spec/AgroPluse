
import os
import json
import joblib
import numpy as np
import pandas as pd

from google.colab import drive

drive.mount("/content/drive")

PROJECT_PATH = "/content/drive/MyDrive/AgroPulse_Final"

DATA_PATH = os.path.join(PROJECT_PATH, "data")
MODEL_PATH = os.path.join(PROJECT_PATH, "model")
RESULTS_PATH = os.path.join(PROJECT_PATH, "results")
BACKEND_PATH = os.path.join(PROJECT_PATH, "backend")

FINAL_MODEL_PATH = os.path.join(
    MODEL_PATH,
    "agropulse_final_model.pkl"
)

final_model_bundle = joblib.load(
    FINAL_MODEL_PATH
)

final_model = final_model_bundle["model"]

final_model_name = final_model_bundle["model_name"]

FEATURES = final_model_bundle["features"]

TARGET = final_model_bundle["target"]

GROUP_COLS = final_model_bundle["group_columns"]

LAG_DAYS = final_model_bundle["lag_days"]

ROLLING_WINDOWS = final_model_bundle["rolling_windows"]

category_mappings = final_model_bundle["category_mappings"]

HISTORY_WINDOW = final_model_bundle["history_window"]

FORECAST_HORIZONS = final_model_bundle["forecast_horizons"]

final_ml_weight = final_model_bundle["ml_weight"]

final_baseline_weight = final_model_bundle["baseline_weight"]

final_baseline_method = final_model_bundle["baseline_method"]

forecast_reliability = final_model_bundle["forecast_reliability"]

backend_history = pd.read_csv(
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

    backend_options = json.load(file)

with open(
    os.path.join(MODEL_PATH, "agropulse_model_metadata.json"),
    encoding="utf-8"
) as file:

    model_metadata = json.load(file)

print("AgroPulse deployment data restored!")
print("Model:", final_model_name)
print("Historical records:", len(backend_history))
