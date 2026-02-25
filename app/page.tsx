import { Suspense } from "react";
import { HeroSection } from "@/components/layout/HeroSection";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductGridSkeleton } from "@/components/product/ProductGridSkeleton";
import { AIAssistantButton } from "@/components/ai/AIAssistantButton";
import "./globals.css";
async function getFeaturedProducts() {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_APP_URL}/api/products?sort=-rating&limit=8`,
    { next: { revalidate: 300 } },
  );
  if (!res.ok) return [];
  const data = await res.json();
  return data.data?.items ?? [];
}

async function getRecommendations() {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_APP_URL}/api/ai/recommend?limit=8`,
    { next: { revalidate: 60 } },
  );
  if (!res.ok) return [];
  const data = await res.json();
  return data.data ?? [];
}

export default async function HomePage() {
  const [featured, recommended] = await Promise.all([
    getFeaturedProducts(),
    getRecommendations(),
  ]);

  return (
    <div className="container mx-auto px-4 py-8 space-y-16">
      <HeroSection />

      <section>
        <h2 className="text-2xl font-bold mb-6">Featured Products</h2>
        <Suspense fallback={<ProductGridSkeleton count={8} />}>
          <ProductGrid products={featured} />
        </Suspense>
      </section>

      {recommended.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-2">Recommended for You</h2>
          <p className="text-muted-foreground mb-6 text-sm">
            AI-powered recommendations based on your preferences
          </p>
          <Suspense fallback={<ProductGridSkeleton count={8} />}>
            <ProductGrid products={recommended} />
          </Suspense>
        </section>
      )}

      <AIAssistantButton />
    </div>
  );
}
