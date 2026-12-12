 
import { useEffect, useState } from "react"; 
import { useParams, Link } from "react-router-dom"; 
 
function CategoryProducts() { 
    const { id } = useParams(); 
 
    const [category, setCategory] = useState(""); 
    const [subcategories, setSubcategories] = useState([]); 
    const [products, setProducts] = useState([]); 
    const [loading, setLoading] = useState(true); 
    const [error, setError] = useState(""); 
 
    useEffect(() => { 
        async function fetchCategoryProducts() { 
            try { 
                setLoading(true); 
                setError(""); 
 
                const response = await fetch( 
                    `${import.meta.env.VITE_API_backend_URL}/categories/${id}/products/` 
                ); 
 
                if (!response.ok) { 
                    throw new Error( 
                        "Failed to fetch category products" 
                    ); 
                } 
 
                const data = await response.json(); 
 
                console.log("Category products:", data); 
 
                setCategory(data.category || ""); 
                setSubcategories(data.subcategories || []); 
                setProducts(data.products || []); 
 
            } catch (error) { 
                console.error( 
                    "Failed to fetch category products:", 
                    error 
                ); 
 
                setError("Failed to load products."); 
 
            } finally { 
                setLoading(false); 
            } 
        } 
 
        fetchCategoryProducts(); 
    }, [id]); 
 
    if (loading) { 
        return ( 
            <div className="min-h-[400px] flex items-center justify-center"> 
                <p className="text-lg"> 
                    Loading products... 
                </p> 
            </div> 
        ); 
    } 
 
    if (error) { 
        return ( 
            <div className="min-h-[400px] flex items-center justify-center"> 
                <p className="text-red-500"> 
                    {error} 
                </p> 
            </div> 
        ); 
    } 
 
    return ( 
        <section className="py-10"> 
 
            <div className="max-w-[1600px] mx-auto px-8"> 
 
                {/* CATEGORY TITLE */} 
                <div className="mb-10"> 
 
                    <h1 className="text-4xl font-bold text-black"> 
                        {category} 
                    </h1> 
 
                    <p className="text-gray-500 mt-2"> 
                        Explore our {category} collection 
                    </p> 
 
                </div> 
 
 
                {/* SUBCATEGORIES */} 
 
                {subcategories.length > 0 && ( 
 
                    <div className="mb-12"> 
 
                        <h2 className="text-2xl font-bold mb-5"> 
                            Shop by Category 
                        </h2> 
 
                        <div className="flex flex-wrap gap-3"> 
 
                            {subcategories.map( 
                                (subcategory) => ( 
 
                                    <Link
                                        key={subcategory.id}
                                        to={`/subcategory/${subcategory.id}`}
                                        className=" 
                                            px-6 
                                            py-3 
                                            border 
                                            border-gray-300 
                                            rounded-full 
                                            hover:bg-black 
                                            hover:text-white 
                                            transition 
                                            inline-block
                                        " 
                                    > 
                                        {subcategory.name} 
                                    </Link> 
 
                                ) 
                            )} 
 
                        </div> 
 
                    </div> 
 
                )} 
 
 
                {/* PRODUCTS */} 
 
                <div> 
 
                    <div className="flex items-center justify-between mb-6"> 
 
                        <h2 className="text-2xl font-bold"> 
                            {category} Products 
                        </h2> 
 
                        <span className="text-gray-500"> 
                            {products.length} Products 
                        </span> 
 
                    </div> 
 
 
                    {products.length === 0 ? ( 
 
                        <div className="py-20 text-center"> 
 
                            <p className="text-gray-500 text-lg"> 
                                No products found in this category. 
                            </p> 
 
                        </div> 
 
                    ) : ( 
 
                        <div className=" 
                            grid 
                            grid-cols-2 
                            sm:grid-cols-2 
                            md:grid-cols-3 
                            lg:grid-cols-4 
                            gap-6 
                        "> 
 
                            {products.map( 
                                (product) => ( 
 
                                    <Link 
                                        key={product.id} 
                                        to={`/products/${product.id}`} 
                                        className=" 
                                            group 
                                            border 
                                            border-gray-200 
                                            rounded-xl 
                                            overflow-hidden 
                                            bg-white 
                                            block 
                                            hover:shadow-lg 
                                            transition-shadow 
                                            duration-300 
                                        " 
                                    > 
 
                                        {/* IMAGE */} 
 
                                        <div className=" 
                                            w-full 
                                            h-[350px] 
                                            overflow-hidden 
                                            bg-gray-100 
                                        "> 
 
                                            <img 
                                                src={product.image} 
                                                alt={product.name} 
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
 
 
                                        {/* INFO */} 
 
                                        <div className="p-4"> 
 
                                            <h3 className=" 
                                                text-lg 
                                                font-semibold 
                                                text-gray-900 
                                            "> 
                                                {product.name} 
                                            </h3> 
 
                                            <p className=" 
                                                text-lg 
                                                font-bold 
                                                mt-2 
                                            "> 
                                                ৳ {product.price} 
                                            </p> 
 
                                        </div> 
 
                                    </Link> 
 
                                ) 
                            )} 
 
                        </div> 
 
                    )} 
 
                </div> 
 
            </div> 
 
        </section> 
    ); 
} 
 
export default CategoryProducts; 
