import { HeroSection, FeaturesSection, Footer } from "@/components/home";

export default function Home() {
  return (
    <div className="flex justify-center">
      <div className="max-w-4xl w-full border-x border-stone-200 flex flex-col justify-center">
        <HeroSection />
        <FeaturesSection />
        <Footer />
      </div>
    </div>
  );
}
