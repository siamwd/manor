import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

// Fetch All Orders
export async function fetchAllOrders() {
    try {
        const response = await axios.get(`${backend_url}/orders/`, {
            headers: {
                Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
            },
        });

        console.log("Orders fetched successfully:", response.data);
        return response.data;
    } catch (error) {
        console.log("Fetch orders error:", error.response?.data);
        console.log("Status:", error.response?.status);
        return [];
    }
}

// Create Order
export async function createOrder(orderData) {
    try {
        const response = await axios.post(
            `${backend_url}/orders/`,
            orderData,
            {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
                },
            }
        );

        console.log("Order created successfully:", response.data);
        return response.data;
    } catch (error) {
        console.log("Create order error:", error.response?.data);
        console.log("Status:", error.response?.status);
        // Rethrow error to let caller handle it
        throw error;
    }
}