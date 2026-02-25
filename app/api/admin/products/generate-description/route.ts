import { NextRequest } from "next/server";
import { getServerUser } from "@/lib/auth";
import { generateProductDescription } from "@/ai/openai";
import { aiRateLimiter } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  const { success } = aiRateLimiter.check(request);
  if (!success) return Response.json({ error: "Rate limit exceeded" }, { status: 429 });

  const user = await getServerUser();
  if (!user || user.role !== "admin") {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { name, category, price, keywords } = await request.json();

    if (!name || !category || !price) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }

    const description = await generateProductDescription(name, category, price, keywords);

    return Response.json({ success: true, data: description });
  } catch (error) {
    console.error("[GENERATE DESC]", error);
    return Response.json({ error: "Failed to generate description" }, { status: 500 });
  }
}
