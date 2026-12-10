import Hero from "../components/hero";
import CategoryGuide from "../components/categoryguide";
import BestSellers from "../components/bestsellers";
import CategoryBento from "../components/categorybento";
import WhyNx from "../components/whynx";
import Lookbook from "../components/lookbook"; // <-- Naya import
import Newsletter from "../components/newsletter";
import usePageMeta from "../hooks/usePageMeta";

export default function Home() {
  usePageMeta(null, "Premium tech accessories across Pakistan. Original products, Cash on Delivery, fast delivery and a 1-year warranty.");
  return (
    <>
      <Hero />
      <CategoryGuide />
      <BestSellers />
      <CategoryBento />
      <WhyNx />
      <Lookbook /> {/* <-- Yahan add karo */}
      <Newsletter />
    </>
  );
}