import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createOrder } from "../../Api/order";

function Checkout() {
    const navigate = useNavigate();

    const cartItems = JSON.parse(localStorage.getItem("cart") || "[]");

    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        address: "",
        city: "Dhaka",
        paymentmethod: "",
    });

    const [loading, setLoading] = useState(false);

    const subtotal = cartItems.reduce((total, item) => {
        const price = Number(item.price || 0);
        const quantity = Number(item.quantity || 1);

        return total + price * quantity;
    }, 0);

    const deliveryCharge = formData.city === "Dhaka" ? 60 : 120;
    const total = subtotal + deliveryCharge;

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (cartItems.length === 0) {
            alert("Your cart is empty.");
            return;
        }

        if (!formData.name || !formData.phone || !formData.address) {
            alert("Please fill in all delivery information.");
            return;
        }

        if (!formData.paymentmethod) {
            alert("Please select a payment method.");
            return;
        }

        setLoading(true);

        const orderData = {
            name: formData.name,
            phone: formData.phone,
            address: formData.address,
            city: formData.city,
            subtotal: subtotal,
            delivery_charge: deliveryCharge,
            total: total,
            paymentmethod: Number(formData.paymentmethod),
            items: cartItems.map((item) => ({
                product: item.id,
                quantity: Number(item.quantity || 1),
                price: Number(item.price || 0),
            })),
        };

        console.log("Order Data:", orderData);

        try {
            const result = await createOrder(orderData);

            console.log("Order Response:", result);

            localStorage.removeItem("cart");
            alert("Order placed successfully!");
            navigate("/orders");
        } catch (error) {
            console.error("Order Error:", error);

            if (error.response?.data) {
                console.error("Backend Error:", error.response.data);

                alert(
                    typeof error.response.data === "object"
                        ? JSON.stringify(error.response.data)
                        : error.response.data
                );
            } else {
                alert("Something went wrong while placing the order.");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-gray-100 py-10 px-4">
            <div className="max-w-6xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-800">
                        Checkout
                    </h1>

                    <p className="text-gray-500 mt-1">
                        Complete your order information
                    </p>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
                        <h2 className="text-xl font-semibold text-gray-800 mb-6">
                            Delivery Information
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Full Name
                                </label>

                                <input
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    type="text"
                                    placeholder="Enter your full name"
                                    required
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Phone Number
                                </label>

                                <input
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    type="text"
                                    placeholder="Enter your phone number"
                                    required
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    City
                                </label>

                                <select
                                    name="city"
                                    value={formData.city}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-500"
                                >
                                    <option value="Dhaka">Dhaka</option>
                                    <option value="Outside Dhaka">
                                        Outside Dhaka
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Full Address
                                </label>

                                <textarea
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="Enter your full delivery address"
                                    required
                                    rows="4"
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Payment Method
                                </label>

                                <select
                                    name="paymentmethod"
                                    value={formData.paymentmethod}
                                    onChange={handleChange}
                                    required
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-500"
                                >
                                    <option value="">
                                        Select Payment Method
                                    </option>

                                    <option value="1">
                                        Cash on Delivery
                                    </option>

                                    <option value="2">
                                        Online Payment
                                    </option>
                                </select>
                            </div>

                            <button
                                type="submit"
                                disabled={loading || cartItems.length === 0}
                                className="w-full bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-400 text-white py-3 rounded-lg font-semibold transition"
                            >
                                {loading
                                    ? "Placing Order..."
                                    : "Place Order"}
                            </button>
                        </form>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm p-6 h-fit">
                        <h2 className="text-xl font-semibold text-gray-800 mb-6">
                            Order Summary
                        </h2>

                        <div className="space-y-4">
                            {cartItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex justify-between text-sm text-gray-600"
                                >
                                    <span>
                                        {item.name} × {item.quantity || 1}
                                    </span>

                                    <span>
                                        ৳{" "}
                                        {(
                                            Number(item.price || 0) *
                                            Number(item.quantity || 1)
                                        ).toFixed(2)}
                                    </span>
                                </div>
                            ))}

                            <div className="border-t pt-4 flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span>৳ {subtotal.toFixed(2)}</span>
                            </div>

                            <div className="flex justify-between text-gray-600">
                                <span>Delivery</span>
                                <span>৳ {deliveryCharge.toFixed(2)}</span>
                            </div>

                            <div className="border-t pt-4 flex justify-between text-lg font-bold text-gray-800">
                                <span>Total</span>
                                <span>৳ {total.toFixed(2)}</span>
                            </div>
                        </div>

                        <Link
                            to="/cart"
                            className="block text-center text-cyan-600 font-medium mt-6 hover:underline"
                        >
                            ← Back to Cart
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Checkout;