
import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

// ===============================
// Fetch All Carousels
// ===============================
export async function fetchAllCarousels() {
    try {
        const response = await axios.get(
            `${backend_url}/carousels/`
        );

        console.log("Carousels fetched successfully:", response.data);

        return response.data;
    } catch (error) {
        console.error(
            "Carousel fetch error:",
            error.response?.data || error.message
        );

        console.error("Status:", error.response?.status);

        return [];
    }
}


// ===============================
// Create Carousel
// ===============================
export async function createCarousel(carousleData) {
    try {
        const formData = new FormData();

        formData.append("title", carousleData.title);
        formData.append("subtitle", carousleData.subtitle || "");
        formData.append("image", carousleData.image);

        formData.append(
            "is_active",
            carousleData.is_active ?? true
        );

        formData.append(
            "order",
            carousleData.order ?? 0
        );

        const response = await axios.post(
            `${backend_url}/carousels/`,
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data",
                    Authorization: `Bearer ${localStorage.getItem(
                        "accessToken"
                    )}`,
                },
            }
        );

        console.log(
            "Carousel created successfully:",
            response.data
        );

        return response.data;

    } catch (error) {
        console.error(
            "Carousel create error:",
            error.response?.data || error.message
        );

        console.error("Status:", error.response?.status);

        return null;
    }
}

