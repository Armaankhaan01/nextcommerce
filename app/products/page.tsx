import { Suspense } from "react";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductGridSkeleton } from "@/components/product/ProductGridSkeleton";
import { ProductFilters } from "@/components/product/ProductFilters";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Products" };

interface SearchParams {
  page?: string;
  category?: string;
  q?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
}

async function getProducts(params: SearchParams) {
  const url = new URL(`${process.env.NEXT_PUBLIC_APP_URL}/api/products`);
  if (params.page) url.searchParams.set("page", params.page);
  if (params.category) url.searchParams.set("category", params.category);
  if (params.q) url.searchParams.set("q", params.q);
  if (params.sort) url.searchParams.set("sort", params.sort);
  if (params.minPrice) url.searchParams.set("minPrice", params.minPrice);
  if (params.maxPrice) url.searchParams.set("maxPrice", params.maxPrice);

  const res = await fetch(url.toString(), { next: { revalidate: 60 } });
  if (!res.ok) return { items: [], totalPages: 1, page: 1, total: 0 };
  const data = await res.json();
  return data.data;
}

interface Props {
  searchParams: Promise<SearchParams>;
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  const data = await getProducts(params);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        <aside className="w-full md:w-64 flex-shrink-0">
          <ProductFilters />
        </aside>

        <div className="flex-1">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Products</h1>
            <p className="text-sm text-muted-foreground">{data.total} results</p>
          </div>

          <Suspense fallback={<ProductGridSkeleton count={12} />}>
            <ProductGrid products={data.items} />
          </Suspense>

          {data.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((p) => (
                <a
                  key={p}
                  href={`?page=${p}${params.category ? `&category=${params.category}` : ""}`}
                  className={`px-3 py-1 rounded border text-sm ${
                    Number(params.page ?? 1) === p
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  }`}
                >
                  {p}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
