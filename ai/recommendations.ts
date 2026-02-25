import { generateEmbedding } from "./openai";
import { findTopSimilar } from "./similarity";
import { connectDB } from "@/lib/db";
import { Product, IProduct } from "@/models/Product";
import { User } from "@/models/User";
import mongoose from "mongoose";

interface ProductWithEmbedding extends IProduct {
  _id: string;
  embedding: number[];
}

export async function getPersonalizedRecommendations(
  userId: string,
  limit = 10
): Promise<IProduct[]> {
  await connectDB();

  const user = await User.findById(userId)
    .populate<{ browsingHistory: IProduct[] }>("browsingHistory")
    .lean();

  if (!user || user.browsingHistory.length === 0) {
    return Product.find({ stock: { $gt: 0 } })
      .sort({ rating: -1 })
      .limit(limit)
      .lean();
  }

  // Build interest profile from browsing history
  const historyEmbeddings = (user.browsingHistory as unknown as ProductWithEmbedding[])
    .filter((p) => p.embedding?.length > 0)
    .map((p) => p.embedding);

  if (historyEmbeddings.length === 0) {
    return Product.find({ stock: { $gt: 0 } }).sort({ rating: -1 }).limit(limit).lean();
  }

  // Average the embeddings to get user interest vector
  const interestVector = averageEmbeddings(historyEmbeddings);

  // Get all products with embeddings (excluding already seen)
  const seenIds = (user.browsingHistory as unknown as ProductWithEmbedding[]).map(
    (p) => new mongoose.Types.ObjectId(p._id)
  );

  const candidates = await Product.find({
    _id: { $nin: seenIds },
    stock: { $gt: 0 },
    embedding: { $exists: true, $not: { $size: 0 } },
  }).lean();

  return findTopSimilar(
    interestVector,
    candidates as unknown as ProductWithEmbedding[],
    limit
  ) as unknown as IProduct[];
}

function averageEmbeddings(embeddings: number[][]): number[] {
  if (embeddings.length === 0) return [];
  const dim = embeddings[0].length;
  const avg = new Array(dim).fill(0);
  for (const emb of embeddings) {
    for (let i = 0; i < dim; i++) avg[i] += emb[i];
  }
  return avg.map((v) => v / embeddings.length);
}

export async function trackBrowsingHistory(
  userId: string,
  productId: string
): Promise<void> {
  await connectDB();
  await User.findByIdAndUpdate(userId, {
    $addToSet: {
      browsingHistory: {
        $each: [new mongoose.Types.ObjectId(productId)],
        $slice: -50, // Keep last 50
      },
    },
  });
}
