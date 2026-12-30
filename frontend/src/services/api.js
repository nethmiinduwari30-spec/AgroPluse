import axios from "axios";
const api = axios.create({baseURL: import.meta.env.VITE_API_URL, timeout:120000, headers:{"Content-Type":"application/json","ngrok-skip-browser-warning":"true"}});
export const checkHealth = async () => (await api.get('/api/health')).data;
export const getOptions = async () => {const {data}=await api.get('/api/options'); return {...data,items:data.vegetables,eligible_groups:data.available_groups};};
export const getLatestDate = async ({item,market,type}) => {const {data}=await api.get('/api/latest-prices',{params:{item,market,price_type:type}}); const row=data.prices.find(r=>r.item===item&&r.market===market&&r.type===type); if(!row) throw new Error('No archived date available.'); return {latest_date:row.latest_date};};
export const getHistory = async params => {const {data}=await api.get('/api/history',{params});return {...data,history:data.history.map(r=>({...r,is_observed:r.is_observed===1||r.is_observed===true}))};};
const payload = d => ({...d,price_type:d.type,last_date:d.cutoff_date,prices:d.manual_prices});
const money = n => Math.round(n*100)/100;
function normalize(d){const change=money((d.forecast.at(-1).predicted_price-d.last_price)/d.last_price*100);return {...d,type:d.price_type,days:d.forecast_days,cutoff_date:d.last_date,summary:{average_price:d.average_price,minimum_price:d.minimum_price,maximum_price:d.maximum_price,lowest_price_date:d.best_purchase_date,price_change_percentage:change,trend:change>1?'Increasing':change< -1?'Decreasing':'Stable'}};}
function plan(d,q){const best=d.forecast.find(r=>r.date===d.best_purchase_date);return {quantity_kg:q,suggested_purchase_date:d.best_purchase_date,recommendation:'Lowest predicted price within the selected forecast period; actual prices may differ.',predicted_price_per_kg:d.best_purchase_price,estimated_purchase_cost:money(q*d.best_purchase_price),reference_purchase_cost:money(q*d.last_price),reference_price:d.last_price,potential_savings:money(q*(d.last_price-d.best_purchase_price)),estimated_lower_cost:money(q*best.lower_estimate),estimated_upper_cost:money(q*best.upper_estimate)};}
export const generatePrediction=async d=>normalize((await api.post('/api/predict',payload(d))).data);
export const generatePurchasePlan=async d=>{const {data}=await api.post('/api/purchase-plan',payload(d));return {...normalize(data),purchase_plan:plan(data,Number(d.quantity))};};
export const compareMarkets=async d=>{const {data}=await api.post('/api/compare',payload(d));const q=Number(d.quantity);const comparisons=data.comparisons.map(r=>({...normalize(r),purchase_plan:plan(r,q)}));return {...data,type:data.price_type,days:data.forecast_days,cutoff_date:data.last_date,quantity_kg:q,suggested_market:data.recommended_market,comparisons};};
export const getModelInfo=async()=> (await api.get('/api/metadata')).data;
export default api;
