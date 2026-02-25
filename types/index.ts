export interface User {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountedPrice?: number;
  images: string[];
  category: string;
  stock: number;
  rating: number;
  embedding?: number[];
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  _id: string;
  user: string | User;
  products: Array<{
    product: string | Product;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: "pending" | "paid" | "shipped" | "delivered" | "cancelled";
  aiFraudScore: number;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface FraudScore {
  score: number;
  risk: "low" | "medium" | "high";
  reasons: string[];
}
