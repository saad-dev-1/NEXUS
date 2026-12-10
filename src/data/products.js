// Products come from the backend API (see services/api.js and utils/productAdapter.js).
// This file only keeps the shared price formatter.

// Price formatter for PKR currency, e.g. 12499 -> "Rs. 12,499"
export const formatPrice = (price) => {
  const num = Math.round(Number(price) || 0);
  return `Rs. ${num.toLocaleString("en-PK")}`;
};
