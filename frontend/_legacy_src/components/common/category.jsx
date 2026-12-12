
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAllCategories } from "../../Api/category";

function Category() {
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        async function fetchCategories() {
            try {
                const data = await fetchAllCategories();

                console.log("Categories:", data);

                if (Array.isArray(data)) {
                    setCategories(data);
                } else {
                    setCategories([]);
                }
            } catch (error) {
                console.error(
                    "Failed to fetch categories:",
                    error
                );

                setCategories([]);
            }
        }

        fetchCategories();
    }, []);

    return (
        <section className="py-10">
            <div className="max-w-[1600px] mx-auto px-8">

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                    {categories.map((category, index) => (

                        <Link
                            key={
                                category.id ??
                                `category-${index}`
                            }
                            to={`/category/${category.id}`}
                            className="group block"
                        >

                            {/* IMAGE */}
                            <div className="w-full h-[520px] overflow-hidden">

                                <img
                                    src={category.image}
                                    alt={category.name}
                                    className="
                                        w-full
                                        h-full
                                        object-cover
                                        transition-transform
                                        duration-500
                                        group-hover:scale-105
                                    "
                                />

                            </div>

                            {/* CATEGORY NAME */}
                            <div className="flex items-center gap-3 mt-5">

                                <h2 className="text-2xl font-bold text-black">
                                    {category.name}
                                </h2>

                                <span
                                    className="
                                        text-2xl
                                        transition-transform
                                        duration-300
                                        group-hover:translate-x-2
                                    "
                                >
                                    →
                                </span>

                            </div>

                        </Link>

                    ))}

                </div>

            </div>
        </section>
    );
}

export default Category;
