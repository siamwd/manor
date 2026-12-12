import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Products from "../common/products";

function SubCategoryProducts() {
    const { id } = useParams();

    const [subcategory, setSubcategory] = useState("");
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const API_URL = import.meta.env.VITE_API_backend_URL;

    useEffect(() => {
        async function fetchSubCategoryProducts() {
            try {
                setLoading(true);
                setError("");

                // Fetch subcategory info and its products
                const response = await fetch(
                    `${API_URL}/subcategory/${id}/products/`
                );

                if (!response.ok) {
                    throw new Error(
                        "Failed to fetch subcategory products"
                    );
                }

                const data = await response.json();

                setSubcategory(data.subcategory || "");
                setProducts(data.products || []);

                console.log("SubCategory products:", data.products);

            } catch (error) {
                console.error(
                    "Failed to fetch subcategory products:",
                    error
                );

                setError("Failed to load products.");

            } finally {
                setLoading(false);
            }
        }

        fetchSubCategoryProducts();
    }, [id, API_URL]);

    if (loading) {
        return (
            <div className="min-h-[400px] flex items-center justify-center">
                <p className="text-lg">
                    Loading products...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-[400px] flex items-center justify-center">
                <p className="text-red-500">
                    {error}
                </p>
            </div>
        );
    }

    return (
        <section className="py-10">

            <div className="max-w-[1600px] mx-auto px-8">

                {/* SUBCATEGORY TITLE */}
                <div className="mb-10">

                    <h1 className="text-4xl font-bold text-black">
                        {subcategory}
                    </h1>

                    <p className="text-gray-500 mt-2">
                        Explore our {subcategory} collection
                    </p>

                </div>

                {/* BACK LINK */}
                <div className="mb-6">
                    <Link
                        to="/cart"
                        className="text-cyan-600 hover:text-cyan-700 font-semibold"
                    >
                        ← Back to Categories
                    </Link>
                </div>

                {/* PRODUCTS GRID */}
                {products.length > 0 ? (
                    <Products products={products} />
                ) : (
                    <div className="text-center py-10">
                        <p className="text-gray-500 text-lg">
                            No products available in this category
                        </p>
                    </div>
                )}

            </div>

        </section>
    );
}

export default SubCategoryProducts;
