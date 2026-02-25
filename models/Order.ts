import mongoose, { Schema, Document } from "mongoose";

export interface IOrderProduct {
  product: mongoose.Types.ObjectId;
  quantity: number;
  price: number;
}

export interface IOrder extends Document {
  user: mongoose.Types.ObjectId;
  products: IOrderProduct[];
  totalAmount: number;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: "pending" | "paid" | "shipped" | "delivered" | "cancelled";
  aiFraudScore: number;
  createdAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    products: [
      {
        product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String },
    status: {
      type: String,
      enum: ["pending", "paid", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    aiFraudScore: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

export const Order =
  mongoose.models.Order ?? mongoose.model<IOrder>("Order", OrderSchema);
