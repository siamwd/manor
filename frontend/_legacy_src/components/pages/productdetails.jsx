
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";

function ProductDetails() {
    const { id } = useParams();

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const backend_url = import.meta.env.VITE_API_backend_URL;

    useEffect(() => {
        async function loadProduct() {
            try {
                setLoading(true);
                setError("");

                const response = await axios.get(
                    `${backend_url}/products/${id}/`
                );

                console.log("Product details:", response.data);

                setProduct(response.data);
            } catch (error) {
                console.error(
                    "Failed to load product:",
                    error.response?.data || error
                );

                setError("Product not found.");
            } finally {
                setLoading(false);
            }
        }

        loadProduct();
    }, [id, backend_url]);

    // =========================
    // ADD TO CART
    // =========================
    function handleAddToCart() {
        if (!product || product.stock <= 0) {
            return;
        }

        // Existing cart get
        const cart = JSON.parse(
            localStorage.getItem("cart") || "[]"
        );

        // Check product already exists
        const existingProduct = cart.find(
            (item) => item.id === product.id
        );

        if (existingProduct) {
            alert("Product already added to cart.");
            return;
        }

        // Add product with quantity 1
        const cartProduct = {
            id: product.id,
            name: product.name,
            image: product.image,
            price:
                product.discount_price ||
                product.price ||
                0,
            quantity: 1,
        };

        cart.push(cartProduct);

        // Save cart
        localStorage.setItem(
            "cart",
            JSON.stringify(cart)
        );

        // Navbar cart count update
        window.dispatchEvent(
            new Event("cartUpdated")
        );

        alert("Product added to cart!");
    }

    // =========================
    // LOADING
    // =========================
    if (loading) {
        return (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">

                <div className="grid md:grid-cols-2 gap-10 animate-pulse">

                    <div className="aspect-square bg-slate-200 rounded-2xl"></div>

                    <div className="space-y-5">

                        <div className="h-4 bg-slate-200 rounded w-1/4"></div>

                        <div className="h-8 bg-slate-200 rounded w-3/4"></div>

                        <div className="h-6 bg-slate-200 rounded w-1/3"></div>

                        <div className="h-24 bg-slate-200 rounded"></div>

                    </div>

                </div>

            </section>
        );
    }

    // =========================
    // ERROR
    // =========================
    if (error || !product) {
        return (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">

                <h2 className="text-2xl font-bold text-slate-900">
                    Product Not Found
                </h2>

                <p className="text-slate-500 mt-2">
                    Sorry, this product is not available.
                </p>

                <Link
                    to="/"
                    className="inline-block mt-6 px-6 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition"
                >
                    Back to Home
                </Link>

            </section>
        );
    }

    return (
        <section className="bg-white py-10 lg:py-16">

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                {/* =========================
                    Breadcrumb
                ========================= */}
                <div className="mb-8 text-sm text-slate-500">

                    <Link
                        to="/"
                        className="hover:text-indigo-600 transition"
                    >
                        Home
                    </Link>

                    <span className="mx-2">
                        /
                    </span>

                    <Link
                        to="/products"
                        className="hover:text-indigo-600 transition"
                    >
                        Products
                    </Link>

                    <span className="mx-2">
                        /
                    </span>

                    <span className="text-slate-900">
                        {product.name}
                    </span>

                </div>

                {/* =========================
                    PRODUCT
                ========================= */}
                <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">

                    {/* =========================
                        PRODUCT IMAGE
                    ========================= */}
                    <div>

                        <div className="relative aspect-square overflow-hidden rounded-2xl bg-slate-50 border border-slate-100">

                            <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover"
                            />

                            {product.is_new_arrival && (
                                <span className="absolute top-4 left-4 px-3 py-1.5 bg-emerald-500 text-white text-xs font-bold uppercase rounded-lg">
                                    New
                                </span>
                            )}

                        </div>

                    </div>

                    {/* =========================
                        PRODUCT INFORMATION
                    ========================= */}
                    <div className="flex flex-col justify-center">

                        {/* Category */}
                        <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">

                            {product.category_name ||
                                product.category?.name ||
                                product.subcategory_name ||
                                "Product"}

                        </p>

                        {/* Name */}
                        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mt-2">

                            {product.name}

                        </h1>

                        {/* =========================
                            RATING
                        ========================= */}
                        <div className="flex items-center gap-2 mt-4">

                            <div className="flex text-amber-400">

                                {[1, 2, 3, 4, 5].map((star) => (

                                    <svg
                                        key={star}
                                        className={`w-5 h-5 ${
                                            star <=
                                            Math.round(
                                                product.rating || 0
                                            )
                                                ? "text-amber-400"
                                                : "text-slate-200"
                                        }`}
                                        fill="currentColor"
                                        viewBox="0 0 20 20"
                                    >

                                        <path d="M9.049 2.927c.3-.921 1.603-1.302 1.902-.38l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />

                                    </svg>

                                ))}

                            </div>

                            <span className="text-sm text-slate-500">
                                ({product.review_count || 0} reviews)
                            </span>

                        </div>

                        {/* =========================
                            PRICE
                        ========================= */}
                        <div className="flex items-center gap-3 mt-6">
                            <p className="text-lg">
                                {product.discount_price && (
                                    <span className="line-through text-gray-400">
                                        ${Number(product.discount_price).toFixed(2)}
                                    </span>
                                )}

                                <span className="font-bold text-black ml-2">
                                    ${Number(product.price || 0).toFixed(2)}
                                </span>
                            </p>
                        </div>

                        {/* =========================
                            STOCK
                        ========================= */}
                        <div className="mt-5">

                            {product.stock > 0 ? (

                                <p className="text-sm font-medium text-emerald-600">
                                    ✓ In Stock ({product.stock} available)
                                </p>

                            ) : (

                                <p className="text-sm font-medium text-red-500">
                                    Out of Stock
                                </p>

                            )}

                        </div>

                        {/* =========================
                            DESCRIPTION
                        ========================= */}
                        <div className="mt-6 border-t border-slate-100 pt-6">

                            <h2 className="text-lg font-semibold text-slate-900">
                                Description
                            </h2>

                            <p className="text-slate-600 leading-7 mt-2">

                                {product.description ||
                                    "No description available for this product."}

                            </p>

                        </div>

                        {/* =========================
                            BUTTONS
                        ========================= */}
                        <div className="flex flex-col sm:flex-row gap-3 mt-8">

                            {/* ADD TO CART */}
                            <button
                                type="button"
                                onClick={handleAddToCart}
                                disabled={!product.stock}
                                className="flex-1 py-3.5 px-6 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition disabled:bg-slate-300 disabled:cursor-not-allowed"
                            >

                                {product.stock > 0
                                    ? "Add to Cart"
                                    : "Out of Stock"}

                            </button>

                            {/* BUY NOW */}
                            <button
                                type="button"
                                disabled={!product.stock}
                                className="flex-1 py-3.5 px-6 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition disabled:bg-slate-300 disabled:cursor-not-allowed"
                            >

                                Buy Now

                            </button>

                        </div>

                        {/* =========================
                            BACK
                        ========================= */}
                        <Link
                            to="/"
                            className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-indigo-600 mt-6 transition"
                        >
                            ← Continue Shopping
                        </Link>

                    </div>

                </div>

            </div>

        </section>
    );
}

export default ProductDetails;
