"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatPrice } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { Order } from "@/types";

interface AdminOrderTableProps {
  orders: Order[];
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  shipped: "bg-blue-100 text-blue-800",
  delivered: "bg-purple-100 text-purple-800",
  cancelled: "bg-red-100 text-red-800",
};

export function AdminOrderTable({
  orders: initialOrders,
}: AdminOrderTableProps) {
  const [orders, setOrders] = useState(initialOrders);
  const { toast } = useToast();

  const updateStatus = async (orderId: string, status: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });

    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? { ...o, status: status as Order["status"] } : o,
        ),
      );
      toast({ title: "Order status updated" });
    } else {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="text-left py-2 pr-4">Order ID</th>
            <th className="text-left py-2 pr-4">Customer</th>
            <th className="text-left py-2 pr-4">Amount</th>
            <th className="text-left py-2 pr-4">Fraud Score</th>
            <th className="text-left py-2 pr-4">Status</th>
            <th className="text-left py-2">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {orders.map((order) => {
            const user = order.user as unknown as {
              name: string;
              email: string;
            } | null;
            return (
              <tr key={order._id} className="hover:bg-muted/50">
                <td className="py-2 pr-4 font-mono text-xs">
                  #{order._id.slice(-8).toUpperCase()}
                </td>
                <td className="py-2 pr-4">
                  <div>{user?.name ?? "Unknown"}</div>
                  <div className="text-xs text-muted-foreground">
                    {user?.email}
                  </div>
                </td>
                <td className="py-2 pr-4 font-medium">
                  {formatPrice(order.totalAmount)}
                </td>
                <td className="py-2 pr-4">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      order.aiFraudScore >= 60
                        ? "bg-red-100 text-red-800"
                        : order.aiFraudScore >= 30
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-green-100 text-green-800"
                    }`}
                  >
                    {order.aiFraudScore}
                  </span>
                </td>
                <td className="py-2 pr-4">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[order.status]}`}
                  >
                    {order.status}
                  </span>
                </td>
                <td className="py-2">
                  <Select
                    defaultValue={order.status}
                    onValueChange={(val) => updateStatus(order._id, val)}
                  >
                    <SelectTrigger className="h-7 w-28 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        "pending",
                        "paid",
                        "shipped",
                        "delivered",
                        "cancelled",
                      ].map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
