# AgroPulse

## Sri Lankan Vegetable Price Forecasting and Purchasing Planning System

AgroPulse is a machine learning-based web application designed to support vegetable purchasing decisions in Sri Lanka.

## Project Objectives

- Predict future vegetable prices.
- Compare prices between Dambulla and Pettah markets.
- Identify suitable purchasing dates.
- Estimate purchasing costs and potential savings.
- Analyse historical vegetable price trends.

## Dataset

- Source: vegetablesSriLanka dataset, originally derived from Central Bank of Sri Lanka price reports.
- Original records: 125,576
- Period: August 2016 – March 2026
- Supported vegetables: 14
- Markets: Dambulla and Pettah
- Price types: Retail and Wholesale

## Machine Learning Model

The final model is Hybrid Tuned LightGBM.

- LightGBM contribution: 60%
- Last-price baseline contribution: 40%
- Input features: 24
- Historical input window: 30 days
- Forecasting periods: 7, 14 and 30 days

## Model Performance

| Forecast Period | MAE | RMSE | R² | MAPE |
|---|---:|---:|---:|---:|
| 7 Days | 42.49 | 83.24 | 0.8820 | 14.75% |
| 14 Days | 53.40 | 102.17 | 0.8223 | 18.86% |
| 30 Days | 72.54 | 140.31 | 0.6651 | 26.33% |

## Application Features

- Dashboard
- Vegetable Price Forecasting
- Market Comparison
- Purchase Planner
- Price History
- Market Insights

## Technologies

- Python
- LightGBM
- XGBoost
- Pandas and NumPy
- Scikit-learn
- Flask REST API
- React
- Vite
- Recharts
- Google Colab
- ngrok

## Project Structure

- backend/ – Flask API and recovery scripts
- data/ – Dataset and processed historical data
- frontend/ – React web application
- model/ – Trained model and metadata
- notebooks/ – Model development notebook
- results/ – Model evaluation results

## Running the Application

### Backend

Open the final Google Colab notebook, mount Google Drive, restore the saved model and start the Flask backend using the recovery cells.

Create an ngrok connection and obtain the public backend URL.

### Frontend

Open a terminal inside the frontend directory.

```bash
npm install
```

Create a .env file inside the frontend directory and configure the backend URL.

```env
VITE_API_URL=https://your-ngrok-url
```

Start the frontend.

```bash
npm run dev
```

Open http://localhost:5173 in a web browser.

## Limitations

The system uses archived vegetable prices rather than live market prices. Forecasting uncertainty increases for longer prediction periods. Estimated purchasing savings are not guaranteed.

## Future Improvements

- Live vegetable price integration
- Additional Sri Lankan markets
- Weather and supply-related features
- Permanent cloud deployment

## Developer

K. Nethmi Iduwari

Student ID: BSSE231029

BSc (Hons) Software Engineering

School of Computing – BCI Campus

Applied Machine Learning Assignment – 2026