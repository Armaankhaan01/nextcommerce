import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { generateEmbedding } from "@/ai/openai";
import { findTopSimilar } from "@/ai/similarity";
import { aiRateLimiter } from "@/lib/rateLimit";

export async function GET(request: NextRequest) {
  const { success } = aiRateLimiter.check(request);

  if (!success) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");
    const limit = Math.min(20, Number(searchParams.get("limit") ?? 10));

    if (!query || query.trim().length < 2) {
      return Response.json({ error: "Query too short" }, { status: 400 });
    }

    await connectDB();

    const [queryEmbedding, products] = await Promise.all([
      generateEmbedding(query),
      Product.find(
        { embedding: { $exists: true, $not: { $size: 0 } }, stock: { $gt: 0 } },
        {
          embedding: 1,
          name: 1,
          description: 1,
          price: 1,
          discountedPrice: 1,
          images: 1,
          category: 1,
          rating: 1,
        },
      ).lean(),
    ]);

    const results = findTopSimilar(
      queryEmbedding,
      products as Array<{
        _id: string;
        embedding: number[];
        [key: string]: unknown;
      }>,
      limit,
    );

    return Response.json({
      success: true,
      data: results.map(({ embedding: _e, ...p }) => p),
    });
  } catch (error) {
    console.error("[AI SEARCH]", error);
    return Response.json({ error: "Search failed" }, { status: 500 });
  }
}
