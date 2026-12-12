
import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
});

// Get all carts
export async function fetchCarts() {
    try {
        const response = await axios.get(
            `${backend_url}/cart/`,
            {
                headers: getHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        console.log(error.response?.data);
        return [];
    }
}

// Create cart
export async function createCart(user) {
    try {
        const response = await axios.post(
            `${backend_url}/cart/`,
            {
                user: user,
            },
            {
                headers: getHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        console.log(error.response?.data);
        return null;
    }
}

// Get all cart items
export async function fetchCartItems() {
    try {
        const response = await axios.get(
            `${backend_url}/cart-items/`,
            {
                headers: getHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        console.log(error.response?.data);
        return [];
    }
}

// Add cart item
export async function addToCart(cart, product, quantity = 1) {
    try {
        const response = await axios.post(
            `${backend_url}/cart-items/`,
            {
                cart: cart,
                product: product,
                quantity: quantity,
            },
            {
                headers: getHeaders(),
            }
        );

        console.log("Added to cart:", response.data);

        return response.data;
    } catch (error) {
        console.log(error.response?.data);
        return null;
    }
}

// Update cart item
export async function updateCartItem(id, quantity) {
    try {
        const response = await axios.patch(
            `${backend_url}/cart-items/${id}/`,
            {
                quantity: quantity,
            },
            {
                headers: getHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        console.log(error.response?.data);
        return null;
    }
}

// Delete cart item
export async function deleteCartItem(id) {
    try {
        const response = await axios.delete(
            `${backend_url}/cart-items/${id}/`,
            {
                headers: getHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        console.log(error.response?.data);
        return null;
    }
}
