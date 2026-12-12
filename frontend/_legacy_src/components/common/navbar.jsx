import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAllCategories } from "../../api/category";


function Navbar() {
    const [cartCount, setCartCount] = useState(0);
    const [categories, setCategories] = useState([]);

    // =========================
    // Cart Count
    // =========================
    useEffect(() => {
        function updateCartCount() {
            const cart = JSON.parse(
                localStorage.getItem("cart") || "[]"
            );

            // আলাদা product এর সংখ্যা
            setCartCount(cart.length);
        }

        // প্রথমবার cart count load
        updateCartCount();

        // ProductDetails থেকে cart update হলে
        window.addEventListener(
            "cartUpdated",
            updateCartCount
        );

        return () => {
            window.removeEventListener(
                "cartUpdated",
                updateCartCount
            );
        };
    }, []);


    async function fetchCategories() {

        const data = await fetchAllCategories();
        console.log(data)

        setCategories(data)

    }
    useEffect(() => {
        fetchCategories();
    }, []);



    return (
        <header className="w-full bg-white border-b border-slate-200">

            <div className="max-w-[1600px] mx-auto px-8">

                <div className="h-[78px] flex items-center gap-8">

                    {/* ================= LOGO ================= */}
                    <Link
                        to="/"
                        className="flex items-center gap-3 shrink-0 group"
                    >
                        {/* Logo */}
                        <div className="flex items-center justify-center w-10 h-10">
                            <img
                                src="/Manor.png"
                                alt="Manor Logo"
                                className="w-24 h-16 object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                        </div>

                        {/* Brand Name */}
                        <span className="text-[30px] font-serif font-extrabold tracking-[0.18em] text-[#07164a] group-hover:text-amber-500 transition-colors duration-300">
                            MANOR
                        </span>
                    </Link>

                    {/* ================= NAVIGATION ================= */}
                    <nav className="flex items-center h-full shrink-0">

                        {/* ALL DROPDOWN */}
                        <div className="relative group">

                            <Link
                                to="#"
                                className="flex items-center gap-2 h-full px-4 text-[18px] font-medium text-slate-900 hover:text-indigo-600 transition-colors"
                            >

                                {/* Menu Icon */}
                                <svg
                                    className="w-5 h-5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M4 6h16M4 12h16M4 18h16"
                                    />
                                </svg>

                                ALL

                                {/* Arrow */}
                                <svg
                                    className="w-4 h-4 transition-transform duration-200 group-hover:rotate-180"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M19 9l-7 7-7-7"
                                    />
                                </svg>

                            </Link>


                            {/* Dropdown */}
                            {/* Dropdown */}
                            <div
                                className="
        invisible opacity-0 translate-y-2
        group-hover:visible group-hover:opacity-100 group-hover:translate-y-0
        transition-all duration-200
        absolute left-0 top-full
        w-64
        bg-white
        border border-slate-200
        rounded-xl
        shadow-xl
        py-2
        z-50
    "
                            >

                                {categories.map((category) => (

                                    <Link
                                        key={category.id}
                                        to={`/category/${category.id}`}
                                        className="
                flex
                items-center
                justify-between
                px-5
                py-3
                text-sm
                text-slate-700
                hover:bg-slate-50
                hover:text-indigo-600
                transition-colors
            "
                                    >

                                        <span>
                                            {category.name}
                                        </span>

                                        <span>
                                            →
                                        </span>

                                    </Link>

                                ))}

                            </div>

                        </div>


                        {categories.map((category) => (
                            <Link
                                key={category.id}
                                to={`/category/${category.id}`}
                                className="flex items-center  h-full px-4 text-[24px] font-medium text-slate-900 hover:text-indigo-600 transition-colors"
                            >
                                {category.navbar_title}
                            </Link>
                        ))}







                    </nav>


                    {/* ================= SPACER ================= */}
                    <div className="flex-1" />


                    {/* ================= SEARCH ================= */}
                    <div className="w-[300px] shrink-0">

                        <form className="relative">

                            <input
                                type="search"
                                placeholder="Search products here"
                                className="w-full h-12 bg-[#f5f5f6] rounded-xl pl-14 pr-14 text-[15px] text-slate-700 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />

                            {/* Search Icon */}
                            <svg
                                className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-black"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M21 21l-4.35-4.35m2.1-5.4a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z"
                                />
                            </svg>


                            {/* Camera Icon */}
                            <button
                                type="button"
                                className="absolute right-4 top-1/2 -translate-y-1/2"
                                aria-label="Search by image"
                            >

                                <svg
                                    className="w-5 h-5 text-black"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="1.8"
                                        d="M4 7h3l1.5-2h7L17 7h3a2 2 0 012 2v9a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z"
                                    />

                                    <circle
                                        cx="12"
                                        cy="13"
                                        r="3.5"
                                        strokeWidth="1.8"
                                    />

                                </svg>

                            </button>

                        </form>

                    </div>


                    {/* ================= ACTION ICONS ================= */}
                    <div className="flex items-center gap-7 shrink-0">

                        {/* Exchange / Compare */}
                        <Link
                            to="#"
                            aria-label="Compare"
                            className="text-black hover:text-indigo-600 transition-colors"
                        >

                            <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="1.8"
                                    d="M7 7h13l-3-3m3 3l-3 3M17 17H4l3 3m-3-3l3-3"
                                />
                            </svg>

                        </Link>


                        {/* ================= CART ================= */}
                        <Link
                            to="/cart"
                            aria-label="Shopping bag"
                            className="relative text-black hover:text-indigo-600 transition-colors"
                        >

                            <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >

                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="1.8"
                                    d="M6 8h12l1 13H5L6 8z"
                                />

                                <path
                                    strokeLinecap="round"
                                    strokeWidth="1.8"
                                    d="M9 8V6a3 3 0 016 0v2"
                                />

                            </svg>


                            {/* Cart Product Count */}
                            {cartCount > 0 && (
                                <span
                                    className="
                                        absolute
                                        -top-2
                                        -right-2
                                        min-w-[18px]
                                        h-[18px]
                                        px-1
                                        flex
                                        items-center
                                        justify-center
                                        bg-red-500
                                        text-white
                                        text-[10px]
                                        font-bold
                                        rounded-full
                                    "
                                >
                                    {cartCount}
                                </span>
                            )}

                        </Link>


                        {/* ================= ACCOUNT ================= */}
                        <Link
                            to="/login"
                            aria-label="Account"
                            className="text-black hover:text-indigo-600 transition-colors"
                        >

                            <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >

                                <circle
                                    cx="12"
                                    cy="8"
                                    r="3.5"
                                    strokeWidth="1.8"
                                />

                                <path
                                    strokeLinecap="round"
                                    strokeWidth="1.8"
                                    d="M5 21a7 7 0 0114 0"
                                />

                            </svg>

                        </Link>

                    </div>

                </div>

            </div>

        </header>
    );
}

export default Navbar;