import axios from "axios";

const backend_url = import.meta.env.VITE_API_backend_URL;

// Fetch All Categories
export async function fetchAllCategories() {
  try {
    const response = await axios.get(`${backend_url}/categories/`, );
                                                                                     
    console.log("Categories fetched successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return [];
  }
}

// Create Category
export async function createCategory(categoryData) {
  try {
    const formData = new FormData();

    formData.append("name", categoryData.name);
    formData.append("navbar_title",categoryData.navbar_title);
    formData.append("image", categoryData.image);

    const response = await axios.post(
      `${backend_url}/categories/`,
      formData,
    
    );

    console.log("Category created successfully:", response.data);
    return response.data;
  } catch (error) {
    console.log(error.response?.data);
    console.log(error.response?.status);
    return null;
  }
}