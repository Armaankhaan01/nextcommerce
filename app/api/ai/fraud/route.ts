import { NextRequest } from "next/server";
import { getServerUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";

export async function GET(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user || user.role !== "admin") {
      return Response.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const threshold = Number(searchParams.get("threshold") ?? 50);

    const flaggedOrders = await Order.find({ aiFraudScore: { $gte: threshold } })
      .populate("user", "name email")
      .populate("products.product", "name price")
      .sort("-aiFraudScore")
      .limit(50)
      .lean();

    return Response.json({ success: true, data: flaggedOrders });
  } catch (error) {
    console.error("[FRAUD ENDPOINT]", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
