"use client";

import { useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductGridSkeleton } from "@/components/product/ProductGridSkeleton";
import { Search, Sparkles } from "lucide-react";
import type { Product } from "@/types";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setSearched(true);

    try {
      const res = await fetch(`/api/ai/search?q=${encodeURIComponent(query)}&limit=12`);
      const data = await res.json();
      setResults(data.data ?? []);
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto mb-10">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold">AI Semantic Search</h1>
        </div>
        <p className="text-muted-foreground mb-6 text-sm">
          Describe what you&apos;re looking for in natural language — our AI understands context and meaning.
        </p>
        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. comfortable running shoes for flat feet..."
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading}>
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
        </form>
      </div>

      {isLoading && <ProductGridSkeleton count={12} />}

      {!isLoading && searched && results.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          No products found. Try a different search.
        </div>
      )}

      {!isLoading && results.length > 0 && (
        <div>
          <p className="text-sm text-muted-foreground mb-6">
            Found {results.length} results for &quot;{query}&quot;
          </p>
          <ProductGrid products={results} />
        </div>
      )}
    </div>
  );
}
