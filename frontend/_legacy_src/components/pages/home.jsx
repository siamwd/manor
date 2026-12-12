import Navbar from "../common/navbar";
import Carousel from "../common/carousel";
import Category from "../common/category";
import Products from "../common/products";
import Flashsell from "./flashsell";
import Newarrival from "./newarrival";
import PromotionalBanner from "./promotionalbanner";
import Footer from "../common/footer";
import { BrowserRouter, Routes, Route } from "react-router-dom";
function Home(){
    return(
        <>
        
        <Carousel/>
        <Category/>
        
        <Newarrival/>
        <Products/>
        <Flashsell/>
        <PromotionalBanner/>
        
        </>
        
    )

}
export default Home;