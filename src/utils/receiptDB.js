
const API_URL = "/api";

// Get student authentication token
const getToken = () => {
  const token = localStorage.getItem("spendwise_token");

  if (!token) {
    throw new Error("Please login again. Authentication token not found.");
  }

  return token;
};

// Common API headers
const getAuthHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
});

// Upload receipt image and details to backend
export const saveReceipt = async ({
  image,
  amount,
  date,
  description,
  category,
}) => {
  if (!image) {
    throw new Error("Receipt image is required.");
  }

  if (!amount || Number(amount) <= 0) {
    throw new Error("A valid receipt amount is required.");
  }

  const formData = new FormData();

  formData.append("image", image);
  formData.append("amount", Number(amount));
  formData.append(
    "date",
    date || new Date().toISOString().split("T")[0]
  );
  formData.append("description", description || "Payment receipt");
  formData.append("category", category || "Other");

  const response = await fetch(`${API_URL}/receipts`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to upload receipt.");
  }

  return data.receipt;
};

// Get receipts belonging to the logged-in student
export const getUserReceipts = async () => {
  const response = await fetch(`${API_URL}/receipts`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load receipts.");
  }

  return data.receipts || [];
};

// Delete a receipt from MongoDB and Cloudinary
export const deleteUserReceipt = async (receiptId) => {
  if (!receiptId) {
    throw new Error("Receipt ID is required.");
  }

  const response = await fetch(
    `${API_URL}/receipts/${encodeURIComponent(receiptId)}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete receipt.");
  }

  return data;
};

// Reload receipts
export const loadReceipts = async () => {
  return getUserReceipts();
};
