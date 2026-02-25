import { NextRequest } from "next/server";
import { openai, CHAT_MODEL } from "@/ai/openai";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { aiRateLimiter } from "@/lib/rateLimit";
import { chatSchema } from "@/lib/validations";
import { ZodError } from "zod";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { success } = aiRateLimiter.check(request);
  if (!success) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { messages } = chatSchema.parse(body);

    await connectDB();

    // Fetch recent products for context
    const products = await Product.find({ stock: { $gt: 0 } }, { embedding: 0 })
      .sort("-rating")
      .limit(20)
      .lean();

    const productContext = products
      .map(
        (p) =>
          `- ${p.name} (${p.category}): ₹${p.discountedPrice ?? p.price}, Rating: ${p.rating}/5, Stock: ${p.stock}`
      )
      .join("\n");

    const systemPrompt = `You are a helpful shopping assistant for an e-commerce store. 
Answer questions ONLY about the products available in this store.
Help customers with product comparisons, usage suggestions, and budget recommendations.
Be concise, friendly, and helpful. Never make up products not in the catalog.

Current Product Catalog:
${productContext}

If asked about something unrelated to shopping or products, politely redirect the conversation.`;

    const stream = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      max_tokens: 500,
      temperature: 0.7,
      stream: true,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content ?? "";
          if (text) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("[AI CHAT]", error);
    return Response.json({ error: "Chat failed" }, { status: 500 });
  }
}
