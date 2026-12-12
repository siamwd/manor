import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

// Fetch All Order Items
export async function fetchAllOrderItems() {
  try {
    const response = await axios.get(`${backend_url}/order-items/`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
    });

    console.log("Order Items fetched successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return [];
  }
}

// Create Order Item
export async function createOrderItem(orderItemData) {
  try {
    const response = await axios.post(
      `${backend_url}/order-items/`,
      orderItemData,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    console.log("Order Item created successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return null;
  }
}