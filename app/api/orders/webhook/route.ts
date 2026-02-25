import { NextRequest } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    if (!signature) {
      return Response.json({ error: "Missing signature" }, { status: 400 });
    }

    // Verify webhook signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(body)
      .digest("hex");

    if (expectedSignature !== signature) {
      return Response.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    const event = JSON.parse(body);
    await connectDB();

    switch (event.event) {
      case "payment.captured": {
        const payment = event.payload.payment.entity;
        await Order.findOneAndUpdate(
          { razorpayOrderId: payment.order_id },
          {
            status: "paid",
            razorpayPaymentId: payment.id,
          }
        );
        break;
      }

      case "payment.failed": {
        const payment = event.payload.payment.entity;
        await Order.findOneAndUpdate(
          { razorpayOrderId: payment.order_id },
          { status: "cancelled" }
        );
        break;
      }

      case "refund.processed": {
        const refund = event.payload.refund.entity;
        await Order.findOneAndUpdate(
          { razorpayPaymentId: refund.payment_id },
          { status: "cancelled" }
        );
        break;
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("[WEBHOOK ERROR]", error);
    return Response.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
