function PromotionalBanner() {
    return (
        <div>
            <section
                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 lg:pb-16"
                aria-label="Promotional banners"
            >
                <div className="flex flex-col gap-5">

                    {/* Banner 1 */}
                    <a
                        href="#"
                        className="group relative rounded-3xl overflow-hidden h-56 sm:h-64"
                    >
                        <img
                            src="https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=700&h=400&fit=crop"
                            alt="Summer sale promotion"
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                        />

                        <div className="absolute inset-0 bg-gradient-to-r from-violet-900/70 to-transparent"></div>

                        <div className="relative h-full flex flex-col justify-center p-8">
                            <span className="text-violet-200 text-sm font-semibold uppercase tracking-wider">
                                Summer Sale
                            </span>

                            <h3 className="text-2xl sm:text-3xl font-bold text-white mt-2 max-w-xs">
                                Unleash Your Boldness
                            </h3>

                            <span className="mt-4 inline-flex items-center text-white font-semibold group-hover:gap-2 transition-all">
                                Shop Now →
                            </span>
                        </div>
                    </a>

                    {/* Banner 2 */}
                    <a
                        href="#"
                        className="group relative rounded-3xl overflow-hidden h-56 sm:h-64"
                    >
                        <img
                            src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=700&h=400&fit=crop"
                            alt="Member exclusive deals"
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                        />

                        <div className="absolute inset-0 bg-gradient-to-r from-teal-900/70 to-transparent"></div>

                        <div className="relative h-full flex flex-col justify-center p-8">
                            <span className="text-teal-200 text-sm font-semibold uppercase tracking-wider">
                                Members Only
                            </span>

                            <h3 className="text-2xl sm:text-3xl font-bold text-white mt-2 max-w-xs">
                                Extra 15% Off Everything
                            </h3>

                            <span className="mt-4 inline-flex items-center text-white font-semibold group-hover:gap-2 transition-all">
                                Join Free →
                            </span>
                        </div>
                    </a>

                </div>
            </section>
        </div>
    );
}

export default PromotionalBanner;