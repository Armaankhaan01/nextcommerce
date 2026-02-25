import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { getServerUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const user = await getServerUser();
  if (!user || user.role !== "admin") {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectDB();

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = 20;
  const status = searchParams.get("status");

  const query = status ? { status } : {};

  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate("user", "name email")
      .populate("products.product", "name")
      .sort("-createdAt")
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(query),
  ]);

  return Response.json({
    success: true,
    data: { orders, total, page, totalPages: Math.ceil(total / limit) },
  });
}

export async function PATCH(request: NextRequest) {
  const user = await getServerUser();
  if (!user || user.role !== "admin") {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { orderId, status } = await request.json();
  const validStatuses = ["pending", "paid", "shipped", "delivered", "cancelled"];

  if (!validStatuses.includes(status)) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  await connectDB();

  const order = await Order.findByIdAndUpdate(orderId, { status }, { new: true });
  if (!order) return Response.json({ error: "Order not found" }, { status: 404 });

  return Response.json({ success: true, data: order });
}
