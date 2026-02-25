import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, Search } from "lucide-react";

export function HeroSection() {
  return (
    <div className="relative rounded-2xl bg-linear-to-br from-primary/10 via-primary/5 to-background border overflow-hidden py-16 px-8 text-center">
      <div className="absolute inset-0 bg-grid-white/[0.02]" />
      <div className="relative">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium mb-4">
          <Sparkles className="h-4 w-4" />
          AI-Powered Shopping
        </div>
        <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-tight">
          Shop Smarter with AI
        </h1>
        <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
          Personalized recommendations, semantic search, and an AI assistant to
          help you find exactly what you need.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Button size="lg" asChild>
            <Link href="/products">
              <ShoppingBag className="h-5 w-5 mr-2" />
              Browse Products
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/search">
              <Search className="h-5 w-5 mr-2" />
              AI Search
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function ShoppingBag({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"
      />
      <line x1="3" y1="6" x2="21" y2="6" strokeLinecap="round" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 10a4 4 0 01-8 0"
      />
    </svg>
  );
}
