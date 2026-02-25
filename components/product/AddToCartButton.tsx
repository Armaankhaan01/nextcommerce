"use client";

import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import type { Product } from "@/types";

interface AddToCartButtonProps {
  product: Product;
}

export function AddToCartButton({ product }: AddToCartButtonProps) {
  const { addItem, openCart } = useCartStore();

  return (
    <Button
      size="lg"
      className="w-full"
      onClick={() => { addItem(product); openCart(); }}
      disabled={product.stock === 0}
    >
      <ShoppingCart className="h-5 w-5 mr-2" />
      {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
    </Button>
  );
}
