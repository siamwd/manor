import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function Cart() {
    const [cart, setCart] = useState([]);

    // =========================
    // LOAD CART
    // =========================
    useEffect(() => {
        const savedCart = JSON.parse(
            localStorage.getItem("cart") || "[]"
        );

        setCart(savedCart);
    }, []);

    // =========================
    // INCREASE QUANTITY
    // =========================
    function increaseQuantity(productId) {
        const updatedCart = cart.map((item) =>
            item.id === productId
                ? {
                      ...item,
                      quantity:
                          Number(item.quantity || 1) + 1,
                  }
                : item
        );

        setCart(updatedCart);

        localStorage.setItem(
            "cart",
            JSON.stringify(updatedCart)
        );
    }

    // =========================
    // DECREASE QUANTITY
    // =========================
    function decreaseQuantity(productId) {
        const updatedCart = cart.map((item) =>
            item.id === productId &&
            Number(item.quantity || 1) > 1
                ? {
                      ...item,
                      quantity:
                          Number(item.quantity || 1) - 1,
                  }
                : item
        );

        setCart(updatedCart);

        localStorage.setItem(
            "cart",
            JSON.stringify(updatedCart)
        );
        window.dispatchEvent(new Event("cartUpdated"));
    }

    // =========================
    // REMOVE PRODUCT
    // =========================
    function removeFromCart(productId) {
        const updatedCart = cart.filter(
            (item) => item.id !== productId
        );

        setCart(updatedCart);

        localStorage.setItem(
            "cart",
            JSON.stringify(updatedCart)
        );
        window.dispatchEvent(
        new Event("cartUpdated")
    );
    }

    // =========================
    // PRODUCT PRICE
    // =========================
    function getProductPrice(item) {
        return Number(
            item.discount_price ||
                item.price ||
                0
        );
    }

    // =========================
    // TOTAL PRICE
    // =========================
    const totalPrice = cart.reduce(
        (total, item) =>
            total +
            getProductPrice(item) *
                Number(item.quantity || 1),
        0
    );

    return (
        <section className="bg-slate-50 min-h-screen py-10 lg:py-16">

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                {/* =========================
                    CART HEADER
                ========================== */}

                <div className="mb-8">

                    <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">
                        Your Shopping
                    </p>

                    <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mt-1">
                        Shopping Cart
                    </h1>

                </div>

                {/* =========================
                    EMPTY CART
                ========================== */}

                {cart.length === 0 ? (

                    <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">

                        <div className="text-5xl mb-4">
                            🛒
                        </div>

                        <h2 className="text-xl font-semibold text-slate-900">
                            Your cart is empty
                        </h2>

                        <p className="text-slate-500 mt-2">
                            You haven't added any
                            products yet.
                        </p>

                        <Link
                            to="/"
                            className="inline-block mt-6 px-6 py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition"
                        >
                            Continue Shopping
                        </Link>

                    </div>

                ) : (

                    /* =========================
                       CART CONTENT
                    ========================== */

                    <div className="grid lg:grid-cols-3 gap-8">

                        {/* =========================
                            CART PRODUCTS
                        ========================== */}

                        <div className="lg:col-span-2 space-y-4">

                            {cart.map((item) => {

                                const price =
                                    getProductPrice(
                                        item
                                    );

                                const quantity =
                                    Number(
                                        item.quantity ||
                                            1
                                    );

                                const itemTotal =
                                    price *
                                    quantity;

                                return (
                                    <div
                                        key={
                                            item.id
                                        }
                                        className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5"
                                    >

                                        <div className="flex gap-4">

                                            {/* PRODUCT IMAGE */}

                                            <div className="w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 overflow-hidden rounded-xl bg-slate-50">

                                                <img
                                                    src={
                                                        item.image
                                                    }
                                                    alt={
                                                        item.name
                                                    }
                                                    className="w-full h-full object-cover"
                                                />

                                            </div>

                                            {/* PRODUCT INFO */}

                                            <div className="flex-1 min-w-0">

                                                <div className="flex justify-between gap-4">

                                                    <div>

                                                        <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                                                            {
                                                                item.name
                                                            }
                                                        </h2>

                                                        {/* PRICE */}

                                                        <div className="flex items-center gap-2 mt-1">

                                                            <p className="text-sm font-medium text-slate-700">
                                                                ৳
                                                                {price.toFixed(
                                                                    2
                                                                )}
                                                            </p>

                                                            {item.discount_price &&
                                                                item.price &&
                                                                Number(
                                                                    item.discount_price
                                                                ) <
                                                                    Number(
                                                                        item.price
                                                                    ) && (
                                                                    <p className="text-xs text-slate-400 line-through">
                                                                        ৳
                                                                        {Number(
                                                                            item.price
                                                                        ).toFixed(
                                                                            2
                                                                        )}
                                                                    </p>
                                                                )}

                                                        </div>

                                                    </div>

                                                    {/* REMOVE */}

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeFromCart(
                                                                item.id
                                                            )
                                                        }
                                                        className="text-sm text-red-500 hover:text-red-600 font-medium"
                                                    >
                                                        Remove
                                                    </button>

                                                </div>

                                                {/* QUANTITY + TOTAL */}

                                                <div className="flex items-center justify-between mt-5">

                                                    {/* QUANTITY */}

                                                    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                decreaseQuantity(
                                                                    item.id
                                                                )
                                                            }
                                                            className="px-3 py-2 text-lg font-semibold hover:bg-slate-100"
                                                        >
                                                            −
                                                        </button>

                                                        <span className="px-4 py-2 font-semibold">
                                                            {
                                                                quantity
                                                            }
                                                        </span>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                increaseQuantity(
                                                                    item.id
                                                                )
                                                            }
                                                            className="px-3 py-2 text-lg font-semibold hover:bg-slate-100"
                                                        >
                                                            +
                                                        </button>

                                                    </div>

                                                    {/* ITEM TOTAL */}

                                                    <p className="text-lg font-bold text-slate-900">
                                                        ৳
                                                        {itemTotal.toFixed(
                                                            2
                                                        )}
                                                    </p>

                                                </div>

                                            </div>

                                        </div>

                                    </div>
                                );
                            })}

                        </div>

                        {/* =========================
                            ORDER SUMMARY
                        ========================== */}

                        <div>

                            <div className="bg-white rounded-2xl border border-slate-100 p-6 sticky top-6">

                                <h2 className="text-xl font-bold text-slate-900">
                                    Order Summary
                                </h2>

                                {/* PRODUCTS */}

                                <div className="flex justify-between mt-6 text-sm">

                                    <span className="text-slate-500">
                                        Products
                                    </span>

                                    <span className="font-medium text-slate-900">
                                        {
                                            cart.length
                                        }
                                    </span>

                                </div>

                                {/* SUBTOTAL */}

                                <div className="flex justify-between mt-4 text-sm">

                                    <span className="text-slate-500">
                                        Subtotal
                                    </span>

                                    <span className="font-medium text-slate-900">
                                        ৳
                                        {totalPrice.toFixed(
                                            2
                                        )}
                                    </span>

                                </div>

                                {/* DELIVERY */}

                                <div className="flex justify-between mt-4 text-sm gap-4">

                                    <span className="text-slate-500">
                                        Delivery
                                    </span>

                                    <span className="font-medium text-emerald-600 text-right">
                                        Dhaka: ৳60
                                        <br />
                                        Outside: ৳120
                                    </span>

                                </div>

                                {/* TOTAL */}

                                <div className="border-t border-slate-100 mt-6 pt-6">

                                    <div className="flex justify-between">

                                        <span className="text-lg font-semibold text-slate-900">
                                            Total
                                        </span>

                                        <span className="text-xl font-bold text-slate-900">
                                            ৳
                                            {totalPrice.toFixed(
                                                2
                                            )}
                                        </span>

                                    </div>

                                </div>

                                {/* CHECKOUT */}

                                <Link
                                    to="/checkout"
                                    className="block text-center w-full mt-10 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition"
                                >
                                    Proceed to Checkout
                                </Link>

                                {/* CONTINUE SHOPPING */}

                                <Link
                                    to="/"
                                    className="block text-center text-sm font-medium text-slate-500 hover:text-indigo-600 mt-4"
                                >
                                    ← Continue Shopping
                                </Link>

                            </div>

                        </div>

                    </div>
                )}

            </div>

        </section>
    );
}

export default Cart;