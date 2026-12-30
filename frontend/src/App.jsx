
import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import Dashboard from "./pages/Dashboard";
import PriceForecast from "./pages/PriceForecast";
import MarketComparison from "./pages/MarketComparison";
import PurchasePlanner from "./pages/PurchasePlanner";
import PriceHistory from "./pages/PriceHistory";
import MarketInsights from "./pages/MarketInsights";

import { checkHealth } from "./services/api";

import "./App.css";

export default function App() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let active = true;

    const verifyConnection = async () => {
      try {
        const data = await checkHealth();

        if (active) {
          setConnected(data.status === "online");
        }
      } catch {
        if (active) setConnected(false);
      }
    };

    verifyConnection();

    const timer = setInterval(verifyConnection, 30000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar connected={connected} />

        <main className="main-content">
          <Header />

          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/forecast" element={<PriceForecast />} />
            <Route path="/comparison" element={<MarketComparison />} />
            <Route path="/planner" element={<PurchasePlanner />} />
            <Route path="/history" element={<PriceHistory />} />
            <Route path="/insights" element={<MarketInsights />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
