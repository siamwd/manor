import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

// Fetch All Payment Methods
export async function fetchAllPaymentMethods() {
  try {
    const response = await axios.get(`${backend_url}/payment-methods/`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    });

    console.log("Payment Methods fetched successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return [];
  }
}

// Create Payment Method
export async function createPaymentMethod(paymentMethodData) {
  try {
    const response = await axios.post(
      `${backend_url}/payment-methods/`,
      paymentMethodData,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    console.log("Payment Method created successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return null;
  }
}