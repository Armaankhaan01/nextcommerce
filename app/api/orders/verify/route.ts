import { NextRequest } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { getServerUser } from "@/lib/auth";
import { paymentVerifySchema } from "@/lib/validations";
import { ZodError } from "zod";

export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } =
      paymentVerifySchema.parse(body);

    // Verify signature server-side using HMAC
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      return Response.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    await connectDB();

    const order = await Order.findOne({
      _id: orderId,
      user: user.userId,
      razorpayOrderId,
    });

    if (!order) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.status === "paid") {
      return Response.json({ success: true, data: order });
    }

    // Update order status
    order.razorpayPaymentId = razorpayPaymentId;
    order.status = "paid";
    await order.save();

    // Deduct stock
    for (const item of order.products) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }

    return Response.json({ success: true, data: { orderId: order._id } });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("[PAYMENT VERIFY]", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
