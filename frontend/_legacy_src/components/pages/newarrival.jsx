
import { useEffect, useState } from "react";
import { fetchNewArrivals } from "../../Api/product";
import { Link } from "react-router-dom";

function Newarrival() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadNewArrivals() {
            try {
                const data = await fetchNewArrivals();

                if (Array.isArray(data)) {
                    setProducts(data.slice(0, 5));
                } else {
                    setProducts([]);
                }
            } catch (error) {
                console.error("Failed to load new arrivals:", error);
                setProducts([]);
            } finally {
                setLoading(false);
            }
        }

        loadNewArrivals();
    }, []);

    if (loading) {
        return (
            <section className="bg-slate-50/80 py-12 lg:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <p className="text-center text-slate-500">
                        Loading new arrivals...
                    </p>
                </div>
            </section>
        );
    }

    return (
        <div>
            <section
                className="bg-slate-50/80 py-12 lg:py-16"
                aria-labelledby="new-arrivals-heading"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
                        <div>
                            <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">
                                Just Landed
                            </p>

                            <h2
                                id="new-arrivals-heading"
                                className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1"
                            >
                                New Arrivals
                            </h2>
                        </div>

                        <Link
                            to="/products"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
                        >
                            See All New →
                        </Link>
                    </div>

                    {/* Products */}
                    {products.length === 0 ? (
                        <p className="text-center text-slate-500 py-10">
                            No new arrivals available.
                        </p>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 lg:gap-5">

                            {products.map((product) => (
                                <Link
                                    key={product.id}
                                    to={`/products/${product.id}`}
                                    className="block"
                                >
                                    <article className="product-card group bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm cursor-pointer">

                                        {/* Image */}
                                        <div className="relative aspect-[4/5] overflow-hidden">

                                            <img
                                                src={product.image}
                                                alt={product.name}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                loading="lazy"
                                            />

                                            {/* New Badge */}
                                            <span className="absolute top-3 left-3 px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-bold uppercase rounded-md">
                                                New
                                            </span>
                                        </div>

                                        {/* Product Info */}
                                        <div className="p-3">

                                            <h3 className="text-sm font-semibold text-slate-900 line-clamp-1">
                                                {product.name}
                                            </h3>

                                            {/* Price */}
                                            <p className="text-base font-bold text-slate-900 mt-1">
                                                ৳{product.price}
                                            </p>

                                        </div>

                                    </article>
                                </Link>
                            ))}

                        </div>
                    )}

                </div>
            </section>
        </div>
    );
}

export default Newarrival;
