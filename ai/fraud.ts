import { openai, CHAT_MODEL } from "./openai";
import type { FraudScore } from "@/types";

interface FraudInput {
  userId: string;
  orderAmount: number;
  orderCount24h: number;
  averageOrderValue: number;
  isNewUser: boolean;
  distinctProductCount: number;
}

export async function assessFraudRisk(input: FraudInput): Promise<FraudScore> {
  const prompt = `You are a fraud detection AI. Analyze this order and return a JSON fraud risk assessment.

Order data:
- User ID: ${input.userId}
- Order Amount: ₹${input.orderAmount}
- Orders in last 24h: ${input.orderCount24h}
- Average historical order value: ₹${input.averageOrderValue}
- Is new user: ${input.isNewUser}
- Distinct products in order: ${input.distinctProductCount}

Return ONLY valid JSON in this exact format:
{
  "score": <0-100 integer, higher = more suspicious>,
  "risk": <"low" | "medium" | "high">,
  "reasons": [<array of string reasons>]
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 200,
      temperature: 0,
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(completion.choices[0].message.content ?? "{}");
    return {
      score: Math.min(100, Math.max(0, result.score ?? 0)),
      risk: result.risk ?? "low",
      reasons: result.reasons ?? [],
    };
  } catch {
    // Fallback: rule-based scoring
    return ruleBased(input);
  }
}

function ruleBased(input: FraudInput): FraudScore {
  let score = 0;
  const reasons: string[] = [];

  if (input.orderCount24h >= 3) {
    score += 30;
    reasons.push("Multiple orders in 24 hours");
  }
  if (input.isNewUser && input.orderAmount > 10000) {
    score += 25;
    reasons.push("Large order from new user");
  }
  if (input.averageOrderValue > 0 && input.orderAmount > input.averageOrderValue * 3) {
    score += 20;
    reasons.push("Order value significantly above historical average");
  }
  if (input.distinctProductCount > 15) {
    score += 15;
    reasons.push("Unusually high number of distinct products");
  }

  const risk = score >= 60 ? "high" : score >= 30 ? "medium" : "low";
  return { score, risk, reasons };
}
