import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const EMBEDDING_MODEL =
  process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small";
export const CHAT_MODEL = process.env.OPENAI_CHAT_MODEL ?? "gpt-4o";

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text.slice(0, 8000),
  });
  console.log("[EMBEDDING]", {
    text,
    embedding: response.data[0].embedding.slice(0, 5),
  });
  return response.data[0].embedding;
}

export async function generateProductDescription(
  name: string,
  category: string,
  price: number,
  keywords?: string,
): Promise<string> {
  const completion = await openai.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are an expert e-commerce copywriter. Generate compelling, SEO-optimized product descriptions that convert. Be concise (150-200 words), highlight benefits, and use persuasive language.",
      },
      {
        role: "user",
        content: `Generate a product description for:
Product: ${name}
Category: ${category}
Price: ₹${price}
${keywords ? `Keywords: ${keywords}` : ""}

Write an engaging description that highlights features, benefits, and creates desire.`,
      },
    ],
    max_tokens: 350,
    temperature: 0.7,
  });

  return completion.choices[0].message.content ?? "";
}
