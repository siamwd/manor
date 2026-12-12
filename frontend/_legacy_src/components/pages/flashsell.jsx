function Flashsell() {

    return (
        <div>
            <section id="flash-sale" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16" aria-labelledby="flash-sale-heading">
                <div className="rounded-3xl bg-gradient-to-br from-rose-600 via-red-600 to-orange-600 p-6 sm:p-8 lg:p-10 overflow-hidden relative">
                    <div className="absolute inset-0 opacity-10" aria-hidden="true">
                        <div className="absolute top-0 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl"></div>
                        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-yellow-300 rounded-full blur-3xl"></div>
                    </div>

                    <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <svg className="w-6 h-6 text-yellow-300" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
                                <span className="text-yellow-200 text-sm font-bold uppercase tracking-wider">Flash Sale</span>
                            </div>
                            <h2 id="flash-sale-heading" className="text-2xl sm:text-3xl font-bold text-white">Deals End In</h2>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3" role="timer" aria-live="polite" aria-label="Flash sale countdown">
                            <div className="text-center">
                                <div className="countdown-digit w-14 sm:w-16 h-14 sm:h-16 rounded-xl flex items-center justify-center">
                                    <span id="countdown-hours" className="text-2xl sm:text-3xl font-bold text-white tabular-nums">08</span>
                                </div>
                                <span className="text-[10px] text-rose-200 uppercase mt-1 block">Hours</span>
                            </div>
                            <span className="text-2xl font-bold text-white/60 pb-4">:</span>
                            <div className="text-center">
                                <div className="countdown-digit w-14 sm:w-16 h-14 sm:h-16 rounded-xl flex items-center justify-center">
                                    <span id="countdown-minutes" className="text-2xl sm:text-3xl font-bold text-white tabular-nums">45</span>
                                </div>
                                <span className="text-[10px] text-rose-200 uppercase mt-1 block">Mins</span>
                            </div>
                            <span className="text-2xl font-bold text-white/60 pb-4">:</span>
                            <div className="text-center">
                                <div className="countdown-digit w-14 sm:w-16 h-14 sm:h-16 rounded-xl flex items-center justify-center">
                                    <span id="countdown-seconds" className="text-2xl sm:text-3xl font-bold text-white tabular-nums">30</span>
                                </div>
                                <span className="text-[10px] text-rose-200 uppercase mt-1 block">Secs</span>
                            </div>
                        </div>
                    </div>

                    <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <article className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/20 hover:bg-white/20 transition-colors group">
                            <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                                <img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&h=300&fit=crop" alt="Running shoes flash deal" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                                <span className="absolute top-2 left-2 px-2 py-0.5 bg-yellow-400 text-slate-900 text-[10px] font-bold rounded-md">-40%</span>
                            </div>
                            <h3 className="text-sm font-semibold text-white truncate">Sport Running Shoes</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-lg font-bold text-white">$71.99</span>
                                <span className="text-sm text-rose-200 line-through">$119.99</span>
                            </div>
                        </article>
                        <article className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/20 hover:bg-white/20 transition-colors group">
                            <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                                <img src="https://images.unsplash.com/photo-1498049794561-7780e7231661?w=300&h=300&fit=crop" alt="Laptop flash deal" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                                <span className="absolute top-2 left-2 px-2 py-0.5 bg-yellow-400 text-slate-900 text-[10px] font-bold rounded-md">-35%</span>
                            </div>
                            <h3 className="text-sm font-semibold text-white truncate">Ultra Slim Laptop</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-lg font-bold text-white">$649.00</span>
                                <span className="text-sm text-rose-200 line-through">$999.00</span>
                            </div>
                        </article>
                        <article className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/20 hover:bg-white/20 transition-colors group hidden sm:block">
                            <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                                <img src="https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=300&h=300&fit=crop" alt="Smartphone flash deal" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                                <span className="absolute top-2 left-2 px-2 py-0.5 bg-yellow-400 text-slate-900 text-[10px] font-bold rounded-md">-25%</span>
                            </div>
                            <h3 className="text-sm font-semibold text-white truncate">Pro Smartphone X</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-lg font-bold text-white">$749.00</span>
                                <span className="text-sm text-rose-200 line-through">$999.00</span>
                            </div>
                        </article>
                        <article className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/20 hover:bg-white/20 transition-colors group hidden lg:block">
                            <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                                <img src="https://images.unsplash.com/photo-1555041469-a586c1170487?w=300&h=300&fit=crop" alt="Gaming chair flash deal" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                                <span className="absolute top-2 left-2 px-2 py-0.5 bg-yellow-400 text-slate-900 text-[10px] font-bold rounded-md">-50%</span>
                            </div>
                            <h3 className="text-sm font-semibold text-white truncate">Ergo Gaming Chair</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-lg font-bold text-white">$199.00</span>
                                <span className="text-sm text-rose-200 line-through">$398.00</span>
                            </div>
                        </article>
                    </div>
                </div>
            </section>

        </div>
    )
}
export default Flashsell