import { notFound } from "next/navigation";
import Image from "next/image";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { formatPrice, calculateDiscount } from "@/lib/utils";
import { trackBrowsingHistory } from "@/ai/recommendations";
import { getServerUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  await connectDB();
  const product = await Product.findById(id, { name: 1, description: 1 }).lean();
  if (!product) return { title: "Product Not Found" };
  return { title: product.name, description: product.description.slice(0, 160) };
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  await connectDB();

  const product = await Product.findById(id, { embedding: 0 }).lean();
  if (!product) notFound();

  // Track browsing history asynchronously
  const user = await getServerUser();
  if (user) {
    trackBrowsingHistory(user.userId, id).catch(console.error);
  }

  const discount =
    product.discountedPrice
      ? calculateDiscount(product.price, product.discountedPrice)
      : null;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Images */}
        <div className="space-y-4">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted">
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              className="object-cover"
              priority
            />
            {discount && (
              <Badge className="absolute top-4 left-4 bg-red-500 text-white">
                -{discount}%
              </Badge>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.images.slice(1).map((img, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                  <Image src={img} alt={`${product.name} ${i + 2}`} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div>
            <Badge variant="outline" className="mb-2">{product.category}</Badge>
            <h1 className="text-3xl font-bold">{product.name}</h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${i < Math.floor(product.rating) ? "fill-yellow-400 text-yellow-400" : "text-muted"}`}
                />
              ))}
            </div>
            <span className="text-muted-foreground text-sm">({product.rating.toFixed(1)})</span>
          </div>

          <div className="space-y-1">
            {product.discountedPrice ? (
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-bold">{formatPrice(product.discountedPrice)}</span>
                <span className="text-xl text-muted-foreground line-through">{formatPrice(product.price)}</span>
              </div>
            ) : (
              <span className="text-3xl font-bold">{formatPrice(product.price)}</span>
            )}
          </div>

          <p className="text-muted-foreground leading-relaxed">{product.description}</p>

          <div className="flex items-center gap-2 text-sm">
            <span className={product.stock > 0 ? "text-green-500" : "text-red-500"}>
              {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
            </span>
          </div>

          <AddToCartButton
            product={{
              _id: product._id.toString(),
              name: product.name,
              description: product.description,
              price: product.price,
              discountedPrice: product.discountedPrice,
              images: product.images,
              category: product.category,
              stock: product.stock,
              rating: product.rating,
              createdAt: product.createdAt?.toISOString() ?? "",
            }}
          />
        </div>
      </div>
    </div>
  );
}
