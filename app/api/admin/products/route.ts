import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { getServerUser } from "@/lib/auth";
import { productSchema } from "@/lib/validations";
import { generateEmbedding } from "@/ai/openai";
import { ZodError } from "zod";

export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user || user.role !== "admin") {
      return Response.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const data = productSchema.parse(body);

    await connectDB();

    // Generate embedding for semantic search
    const embeddingText = `${data.name} ${data.description} ${data.category}`;
    const embedding = await generateEmbedding(embeddingText);

    const product = await Product.create({ ...data, embedding });

    return Response.json({ success: true, data: product }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("[ADMIN PRODUCT CREATE]", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user || user.role !== "admin") {
      return Response.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = 20;

    const [items, total] = await Promise.all([
      Product.find({}, { embedding: 0 })
        .sort("-createdAt")
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(),
    ]);

    return Response.json({
      success: true,
      data: { items, total, page, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("[ADMIN PRODUCTS GET]", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
