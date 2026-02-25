"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

const CATEGORIES = ["Electronics", "Clothing", "Books", "Home & Garden", "Sports", "Beauty", "Toys", "Food"];

export function ProductFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const setFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value); else params.delete(key);
    params.delete("page");
    router.push(`/products?${params.toString()}`);
  };

  const activeCategory = searchParams.get("category");

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold mb-3">Categories</h3>
        <div className="space-y-1">
          <Button
            variant={!activeCategory ? "secondary" : "ghost"}
            size="sm"
            className="w-full justify-start"
            onClick={() => setFilter("category", null)}
          >
            All Categories
          </Button>
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              variant={activeCategory === cat ? "secondary" : "ghost"}
              size="sm"
              className="w-full justify-start"
              onClick={() => setFilter("category", cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-3">Price Range</h3>
        <div className="flex gap-2">
          <div>
            <Label className="text-xs">Min (₹)</Label>
            <Input
              type="number"
              placeholder="0"
              className="h-8 text-sm"
              defaultValue={searchParams.get("minPrice") ?? ""}
              onBlur={(e) => setFilter("minPrice", e.target.value || null)}
            />
          </div>
          <div>
            <Label className="text-xs">Max (₹)</Label>
            <Input
              type="number"
              placeholder="Any"
              className="h-8 text-sm"
              defaultValue={searchParams.get("maxPrice") ?? ""}
              onBlur={(e) => setFilter("maxPrice", e.target.value || null)}
            />
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-3">Sort By</h3>
        <div className="space-y-1">
          {[
            { label: "Newest", value: "-createdAt" },
            { label: "Price: Low to High", value: "price" },
            { label: "Price: High to Low", value: "-price" },
            { label: "Top Rated", value: "-rating" },
          ].map((opt) => (
            <Button
              key={opt.value}
              variant={searchParams.get("sort") === opt.value ? "secondary" : "ghost"}
              size="sm"
              className="w-full justify-start"
              onClick={() => setFilter("sort", opt.value)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
