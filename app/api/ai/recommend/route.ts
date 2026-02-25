import { NextRequest } from "next/server";
import { getServerUser } from "@/lib/auth";
import { getPersonalizedRecommendations } from "@/ai/recommendations";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const user = await getServerUser();
    const { searchParams } = new URL(request.url);
    const limit = Math.min(20, Number(searchParams.get("limit") ?? 10));

    if (!user) {
      // Return top-rated products for anonymous users
      const products = await Product.find({ stock: { $gt: 0 } }, { embedding: 0 })
        .sort("-rating")
        .limit(limit)
        .lean();
      return Response.json({ success: true, data: products });
    }

    const recommendations = await getPersonalizedRecommendations(user.userId, limit);

    return Response.json({
      success: true,
      data: recommendations.map((p: Record<string, unknown>) => {
        const { embedding: _e, ...rest } = p as { embedding: unknown; [key: string]: unknown };
        return rest;
      }),
    });
  } catch (error) {
    console.error("[RECOMMEND]", error);
    return Response.json({ error: "Failed to get recommendations" }, { status: 500 });
  }
}
