
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function ForecastChart({ forecast }) {
  return (
    <ResponsiveContainer width="100%" height={350}>
      <LineChart
        data={forecast}
        margin={{
          top: 15,
          right: 20,
          left: 5,
          bottom: 10,
        }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="#e2e6dc"
        />

        <XAxis
          dataKey="date"
          tickFormatter={(value) => value.slice(5)}
          tick={{ fontSize: 12 }}
        />

        <YAxis
          tick={{ fontSize: 12 }}
          domain={[0, "auto"]}
        />

        <Tooltip
          labelFormatter={formatDate}
          formatter={(value) =>
            formatCurrency(value) + "/kg"
          }
        />

        <Legend />

        <Line
          type="monotone"
          dataKey="predicted_price"
          name="Predicted Price"
          stroke="#1B4332"
          strokeWidth={3}
          dot={{ r: 3 }}
        />

        <Line
          type="monotone"
          dataKey="upper_estimate"
          name="Upper Estimate"
          stroke="#D9A441"
          strokeDasharray="5 5"
          dot={false}
        />

        <Line
          type="monotone"
          dataKey="lower_estimate"
          name="Lower Estimate"
          stroke="#A3B18A"
          strokeDasharray="5 5"
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
