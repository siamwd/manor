import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAllProducts } from "../../Api/product";

function Products({ products: productsProp }) {
    const [products, setProducts] = useState(productsProp ?? []);
    const [loading, setLoading] = useState(productsProp === undefined);

    useEffect(() => {
        // When a parent page supplies products (e.g. subcategory products),
        // render exactly those products. Do NOT fetch /products/ again.
        if (productsProp !== undefined) {
            setProducts(Array.isArray(productsProp) ? productsProp : []);
            setLoading(false);
            return;
        }

        // On pages that don't pass products, keep the original "all products" behavior.
        async function fetchProducts() {
            try {
                const data = await fetchAllProducts();
                setProducts(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("Failed to fetch products:", error);
                setProducts([]);
            } finally {
                setLoading(false);
            }
        }

        fetchProducts();
    }, [productsProp]);

    if (loading) {
        return (
            <section className="py-12">
                <div className="max-w-7xl mx-auto px-4">
                    <p className="text-center text-slate-500">
                        Loading products...
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="py-12">
            <div className="max-w-7xl mx-auto px-4">

                <div className="flex items-center justify-between mb-8">
                    <div>
                        <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">
                            Curated for You
                        </p>

                        <h2 className="text-3xl font-bold text-slate-900 mt-1">
                            Featured Products
                        </h2>
                    </div>

                    {productsProp === undefined && (
                        <Link
                            to="/products"
                            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                            View All →
                        </Link>
                    )}
                </div>

                {products.length === 0 ? (
                    <p className="text-center text-slate-500 py-10">
                        No products available.
                    </p>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                        {products.slice(0, productsProp === undefined ? 8 : products.length).map((product) => (
                            <Link
                                to={`/products/${product.id}`}
                                key={product.id}
                                className="group block"
                            >
                                <div className="relative aspect-square overflow-hidden bg-slate-50 rounded-2xl">
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        loading="lazy"
                                    />

                                    {product.is_new_arrival && (
                                        <span className="absolute top-3 left-3 px-2.5 py-1 bg-emerald-500 text-white text-[10px] font-bold uppercase rounded-lg">
                                            New
                                        </span>
                                    )}

                                    {!product.is_new_arrival && (
                                        <span className="absolute top-3 left-3 px-2.5 py-1 bg-indigo-600 text-white text-[10px] font-bold uppercase rounded-lg">
                                            Featured
                                        </span>
                                    )}
                                </div>

                                <div className="p-3">
                                    <p className="text-xs text-slate-400 uppercase tracking-wide">
                                        {product.category_name ||
                                            product.category?.name ||
                                            product.subcategory_name ||
                                            "Product"}
                                    </p>

                                    <h3 className="text-sm font-semibold text-slate-900 mt-1">
                                        {product.name}
                                    </h3>

                                    <div className="flex items-center gap-1 mt-2">
                                        <div className="flex text-amber-400">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <span key={star}>
                                                    {star <= Math.round(product.rating || 0)
                                                        ? "★"
                                                        : "☆"}
                                                </span>
                                            ))}
                                        </div>

                                        <span className="text-xs text-slate-400">
                                            ({product.review_count || 0})
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 mt-2">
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
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default Products;
