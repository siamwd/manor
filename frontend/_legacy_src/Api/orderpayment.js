import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

// Fetch All Order Payments
export async function fetchAllOrderPayments() {
  try {
    const response = await axios.get(`${backend_url}/order-payments/`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    });

    console.log("Order Payments fetched successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return [];
  }
}

// Create Order Payment
export async function createOrderPayment(orderPaymentData) {
  try {
    const response = await axios.post(
      `${backend_url}/order-payments/`,
      orderPaymentData,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    console.log("Order Payment created successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return null;
  }
}