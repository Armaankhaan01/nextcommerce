import { NextRequest } from "next/server";
import Razorpay from "razorpay";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { Order } from "@/models/Order";
import { User } from "@/models/User";
import { getServerUser } from "@/lib/auth";
import { orderCreateSchema } from "@/lib/validations";
import { assessFraudRisk } from "@/ai/fraud";
import { generateReceipt } from "@/lib/utils";
import { ZodError } from "zod";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { products: orderProducts } = orderCreateSchema.parse(body);

    await connectDB();

    // Fetch products and validate stock
    const productIds = orderProducts.map((p) => p.productId);
    const dbProducts = await Product.find({ _id: { $in: productIds } });

    if (dbProducts.length !== productIds.length) {
      return Response.json({ error: "One or more products not found" }, { status: 400 });
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of orderProducts) {
      const product = dbProducts.find((p) => p._id.toString() === item.productId);
      if (!product) continue;

      if (product.stock < item.quantity) {
        return Response.json(
          { error: `Insufficient stock for ${product.name}` },
          { status: 400 }
        );
      }

      const price = product.discountedPrice ?? product.price;
      totalAmount += price * item.quantity;
      orderItems.push({ product: product._id, quantity: item.quantity, price });
    }

    // AI Fraud Detection
    const recentOrders = await Order.countDocuments({
      user: user.userId,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    const userOrders = await Order.find({ user: user.userId, status: "paid" }).lean();
    const avgOrderValue =
      userOrders.length > 0
        ? userOrders.reduce((s, o) => s + o.totalAmount, 0) / userOrders.length
        : 0;

    const fraudResult = await assessFraudRisk({
      userId: user.userId,
      orderAmount: totalAmount,
      orderCount24h: recentOrders,
      averageOrderValue: avgOrderValue,
      isNewUser: userOrders.length === 0,
      distinctProductCount: orderItems.length,
    });

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: totalAmount * 100, // paise
      currency: "INR",
      receipt: generateReceipt(),
    });

    // Save order to DB
    const order = await Order.create({
      user: user.userId,
      products: orderItems,
      totalAmount,
      razorpayOrderId: razorpayOrder.id,
      status: "pending",
      aiFraudScore: fraudResult.score,
    });

    return Response.json({
      success: true,
      data: {
        orderId: order._id,
        razorpayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        fraudRisk: fraudResult.risk,
        keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("[ORDER CREATE]", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
