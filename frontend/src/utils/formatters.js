
export const formatCurrency = (value) => {
  if (value === null || value === undefined) return "—";

  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
};

export const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const formatNumber = (value) => {
  return Number(value).toLocaleString("en-LK", {
    maximumFractionDigits: 2,
  });
};
