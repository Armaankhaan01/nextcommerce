import { getServerUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export async function GET() {
  const user = await getServerUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const dbUser = await User.findById(user.userId, { password: 0 }).lean();
  if (!dbUser) return Response.json({ error: "User not found" }, { status: 404 });

  return Response.json({ success: true, data: dbUser });
}
