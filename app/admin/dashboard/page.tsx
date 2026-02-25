import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { User } from "@/models/User";
import { getServerUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingBag, Users, Package, AlertTriangle } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { AdminOrderTable } from "@/components/admin/AdminOrderTable";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const user = await getServerUser();
  if (!user || user.role !== "admin") redirect("/");

  await connectDB();

  const [totalOrders, totalProducts, totalUsers, revenue, recentOrders, flaggedOrders] =
    await Promise.all([
      Order.countDocuments(),
      Product.countDocuments(),
      User.countDocuments({ role: "user" }),
      Order.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
      Order.find()
        .populate("user", "name email")
        .populate("products.product", "name")
        .sort("-createdAt")
        .limit(10)
        .lean(),
      Order.countDocuments({ aiFraudScore: { $gte: 50 } }),
    ]);

  const totalRevenue = revenue[0]?.total ?? 0;

  const stats = [
    { title: "Total Revenue", value: formatPrice(totalRevenue), icon: ShoppingBag, color: "text-green-500" },
    { title: "Total Orders", value: totalOrders, icon: Package, color: "text-blue-500" },
    { title: "Total Customers", value: totalUsers, icon: Users, color: "text-purple-500" },
    { title: "Flagged Orders", value: flaggedOrders, icon: AlertTriangle, color: "text-red-500" },
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <AdminOrderTable orders={JSON.parse(JSON.stringify(recentOrders))} />
        </CardContent>
      </Card>
    </div>
  );
}
