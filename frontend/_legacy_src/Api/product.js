import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

// Fetch All Products
export async function fetchAllProducts() {
  try {
    const response = await axios.get(`${backend_url}/products/`, );

    console.log("Products fetched successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return [];
  }
}
export async function fetchNewArrivals() {
    try {
        const response = await axios.get(
            `${backend_url}/products/new-arrivals/`,
           
        );

        console.log("New arrivals:", response.data);

        return response.data;
    } catch (error) {
        console.log(error.response?.data);
        console.log(error.response?.status);

        return [];
    }
}
// Create Product
export async function createProduct(productData) {
  try {
    const formData = new FormData();

    formData.append("name", productData.name);
    formData.append("subcategory", productData.subcategory);
    formData.append("image", productData.image);
    formData.append("description", productData.description);
    formData.append("previous_price", productData.previous_price);
    formData.append("price", productData.price);
    formData.append("discount_price", productData.discount_price);
    formData.append("stock", productData.stock);
    formData.append("is_available", productData.is_available);
    formData.append("is_new_arrival", productData.is_new_arrival);

    const response = await axios.post(
      `${backend_url}/products/`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    console.log("Product created successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return null;
  }
}