
import { useEffect, useState } from "react";

function Carousel() {
    const [carousels, setCarousels] = useState([]);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_backend_URL;

    // Remove /api from backend URL for media files
    const MEDIA_URL = API_URL.replace(/\/api\/?$/, "");

    // ================= FETCH CAROUSELS =================
    useEffect(() => {
        const fetchCarousels = async () => {
            try {
                // IMPORTANT: carousels (plural)
                const response = await fetch(`${API_URL}/carousels/`);

                if (!response.ok) {
                    throw new Error(
                        `Failed to fetch carousel: ${response.status}`
                    );
                }

                const data = await response.json();

                console.log("Carousels:", data);

                setCarousels(
                    Array.isArray(data)
                        ? data
                        : data.results || []
                );
            } catch (error) {
                console.error("Carousel Error:", error);
                setCarousels([]);
            } finally {
                setLoading(false);
            }
        };

        fetchCarousels();
    }, [API_URL]);

    // ================= AUTO SLIDE =================
    useEffect(() => {
        if (carousels.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentSlide((prev) =>
                prev === carousels.length - 1
                    ? 0
                    : prev + 1
            );
        }, 5000);

        return () => clearInterval(interval);
    }, [carousels.length]);

    // ================= NEXT SLIDE =================
    const nextSlide = () => {
        setCurrentSlide((prev) =>
            prev === carousels.length - 1
                ? 0
                : prev + 1
        );
    };

    // ================= PREVIOUS SLIDE =================
    const prevSlide = () => {
        setCurrentSlide((prev) =>
            prev === 0
                ? carousels.length - 1
                : prev - 1
        );
    };

    // ================= LOADING =================
    if (loading) {
        return (
            <section className="w-full">
                <div className="w-full h-[450px] bg-gray-200 animate-pulse" />
            </section>
        );
    }

    // ================= EMPTY =================
    if (carousels.length === 0) {
        return null;
    }

    return (
        <section className="w-full">

            {/* ================= CAROUSEL ================= */}
            <div className="relative w-full h-[650px] overflow-hidden">

                {carousels.map((carousel, index) => {

                    const imageUrl = carousel.image?.startsWith("http")
                        ? carousel.image
                        : `${MEDIA_URL}${carousel.image}`;

                    return (
                        <div
                            key={carousel.id}
                            className={`
                                absolute inset-0
                                transition-opacity duration-500
                                ${
                                    currentSlide === index
                                        ? "opacity-100 z-10"
                                        : "opacity-0 z-0"
                                }
                            `}
                        >

                            {/* ================= IMAGE ================= */}
                            <img
                                src={imageUrl}
                                alt={carousel.title || "Carousel"}
                                className="w-full h-full object-cover"
                            />

                            {/* ================= OVERLAY ================= */}
                            <div className="absolute inset-0 bg-black/20" />

                            {/* ================= CONTENT ================= */}
                            <div className="
                                absolute
                                left-[6%]
                                top-1/2
                                -translate-y-1/2
                                text-white
                                max-w-2xl
                            ">

                                {carousel.title && (
                                    <h1 className="
                                        text-4xl
                                        md:text-5xl
                                        font-bold
                                        leading-tight
                                        drop-shadow-lg
                                    ">
                                        {carousel.title}
                                    </h1>
                                )}

                                {carousel.subtitle && (
                                    <p className="
                                        mt-5
                                        text-base
                                        md:text-lg
                                        leading-relaxed
                                        drop-shadow-md
                                    ">
                                        {carousel.subtitle}
                                    </p>
                                )}

                            </div>
                        </div>
                    );
                })}

                {/* ================= LEFT ARROW ================= */}
                {carousels.length > 1 && (
                    <button
                        type="button"
                        onClick={prevSlide}
                        aria-label="Previous slide"
                        className="
                            absolute
                            left-5
                            top-1/2
                            -translate-y-1/2
                            z-20
                            w-12
                            h-12
                            md:w-14
                            md:h-14
                            rounded-full
                            bg-black/30
                            hover:bg-black/50
                            text-white
                            flex
                            items-center
                            justify-center
                            text-3xl
                            cursor-pointer
                            transition
                        "
                    >
                        ‹
                    </button>
                )}

                {/* ================= RIGHT ARROW ================= */}
                {carousels.length > 1 && (
                    <button
                        type="button"
                        onClick={nextSlide}
                        aria-label="Next slide"
                        className="
                            absolute
                            right-5
                            top-1/2
                            -translate-y-1/2
                            z-20
                            w-12
                            h-12
                            md:w-14
                            md:h-14
                            rounded-full
                            bg-black/30
                            hover:bg-black/50
                            text-white
                            flex
                            items-center
                            justify-center
                            text-3xl
                            cursor-pointer
                            transition
                        "
                    >
                        ›
                    </button>
                )}

                {/* ================= DOTS ================= */}
                {carousels.length > 1 && (
                    <div className="
                        absolute
                        bottom-7
                        left-1/2
                        -translate-x-1/2
                        z-30
                        flex
                        gap-3
                    ">
                        {carousels.map((carousel, index) => (
                            <button
                                key={carousel.id}
                                type="button"
                                onClick={() =>
                                    setCurrentSlide(index)
                                }
                                aria-label={`Go to slide ${index + 1}`}
                                className={`
                                    w-3
                                    h-3
                                    rounded-full
                                    cursor-pointer
                                    transition-all
                                    ${
                                        currentSlide === index
                                            ? "bg-white scale-110"
                                            : "bg-white/50 hover:bg-white"
                                    }
                                `}
                            />
                        ))}
                    </div>
                )}
            </div>

            

        </section>
    );
}

export default Carousel;
