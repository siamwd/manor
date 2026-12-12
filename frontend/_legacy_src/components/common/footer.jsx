function Footer() {
    return (
        <footer className="w-full">

            {/* ================= BENEFITS ================= */}
            <section className="bg-white py-12 lg:py-16">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">

                        {/* Free Shipping */}
                        <div className="flex items-start gap-5">
                            <div className="w-20 h-20 shrink-0 rounded-full border border-gray-900 flex items-center justify-center">
                                <svg
                                    className="w-9 h-9 text-blue-900"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                >
                                    <path d="M3 6h11v11H3z" />
                                    <path d="M14 9h4l3 3v5h-7z" />
                                    <circle cx="7" cy="18" r="2" />
                                    <circle cx="18" cy="18" r="2" />
                                </svg>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-gray-950">
                                    Free Shipping
                                </h3>
                                <p className="mt-3 text-base leading-6 text-slate-500">
                                    Enjoy free shipping on all orders
                                </p>
                            </div>
                        </div>


                        {/* Product Replace */}
                        <div className="flex items-start gap-5">
                            <div className="w-20 h-20 shrink-0 rounded-full border border-gray-900 flex items-center justify-center">
                                <svg
                                    className="w-9 h-9 text-blue-900"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                >
                                    <path d="M4 7h16v13H4z" />
                                    <path d="M4 7l2-4h12l2 4" />
                                    <path d="M9 11h6" />
                                </svg>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-gray-950">
                                    Product Replace
                                </h3>
                                <p className="mt-3 text-base leading-6 text-slate-500">
                                    Easy Product Replacement Available!
                                </p>
                            </div>
                        </div>


                        {/* EMI */}
                        <div className="flex items-start gap-5">
                            <div className="w-20 h-20 shrink-0 rounded-full border border-gray-900 flex items-center justify-center">
                                <span className="text-4xl font-light text-blue-900">
                                    $
                                </span>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-gray-950">
                                    Emi Available
                                </h3>
                                <p className="mt-3 text-base leading-6 text-slate-500">
                                    No cost EMI available on all major credit cards
                                </p>
                            </div>
                        </div>


                        {/* Support */}
                        <div className="flex items-start gap-5">
                            <div className="w-20 h-20 shrink-0 rounded-full border border-gray-900 flex items-center justify-center">
                                <svg
                                    className="w-9 h-9 text-blue-900"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                >
                                    <path d="M4 13v-1a8 8 0 0116 0v1" />
                                    <path d="M4 13h3v6H5a1 1 0 01-1-1v-5z" />
                                    <path d="M20 13h-3v6h2a1 1 0 001-1v-5z" />
                                </svg>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-gray-950">
                                    24/7 Support
                                </h3>
                                <p className="mt-3 text-base leading-6 text-slate-500">
                                    Dedicated 24/7 support via chat and email
                                </p>
                            </div>
                        </div>

                    </div>
                </div>
            </section>


            {/* ================= FOOTER MAIN ================= */}
            <section className="bg-[#f7f4ee]">
                <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14 lg:py-16">

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-20">

                        {/* Links Column 1 */}
                        <div className="grid grid-cols-2 gap-10 lg:col-span-2 lg:max-w-2xl">

                            <div>
                                <ul className="space-y-6 text-[17px] text-gray-950">
                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            About Us
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Contact Us
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Customer Service
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            What's New
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Terms of Use
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Terms & Conditions
                                        </a>
                                    </li>
                                </ul>
                            </div>


                            <div>
                                <ul className="space-y-6 text-[17px] text-gray-950">
                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Privacy Policy
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Payment Policy
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Shipping Policy
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Refund Policy
                                        </a>
                                    </li>

                                    <li>
                                        <a href="#" className="hover:text-blue-900 transition">
                                            Return Policy
                                        </a>
                                    </li>
                                </ul>
                            </div>

                        </div>


                        {/* Newsletter */}
                        <div className="lg:justify-self-end lg:max-w-md w-full">

                            <h2 className="text-3xl lg:text-4xl italic font-medium leading-tight text-blue-950">
                                Get Ready for our
                                <br />
                                Fun Newsletter!
                            </h2>

                            <p className="mt-6 text-sm text-gray-900">
                                Subscribe to stay in touch.
                            </p>


                            <form className="mt-8 flex items-center w-full h-[74px] rounded-2xl border border-[#e5d9c5] bg-[#f5eee3] p-2">

                                <input
                                    type="email"
                                    placeholder="email@example.com"
                                    className="min-w-0 flex-1 bg-transparent px-5 text-base text-gray-900 placeholder:text-slate-400 outline-none"
                                />

                                <button
                                    type="submit"
                                    className="h-full px-7 rounded-2xl bg-white text-base font-semibold text-gray-950 shadow-sm hover:bg-gray-50 transition"
                                >
                                    Subscribe
                                </button>

                            </form>

                        </div>

                    </div>
                </div>
            </section>


            {/* ================= COPYRIGHT ================= */}
            <div className="bg-[#f1eadd]">
                <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5">
                    <p className="text-base text-slate-600">
                        © Copyright 2010 - 2026, Webkul Software (Registered in India).
                        All rights reserved.
                    </p>
                </div>
            </div>

        </footer>
    );
}

export default Footer;