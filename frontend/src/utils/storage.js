
const STORAGE_KEY = "agropulse_final_latest_prediction_v1";

export const saveLatestPrediction = (data) => {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...data,
      saved_at: new Date().toISOString(),
    })
  );
};

export const getLatestPrediction = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const clearLatestPrediction = () => {
  localStorage.removeItem(STORAGE_KEY);
};
