import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { signToken, createAuthResponse } from "@/lib/auth";
import { loginSchema } from "@/lib/validations";
import { ZodError } from "zod";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    await connectDB();

    const user = await User.findOne({ email });
    if (!user) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const isValid = await user.comparePassword(password);
    if (!isValid) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return createAuthResponse(
      {
        success: true,
        data: { _id: user._id, name: user.name, email: user.email, role: user.role },
      },
      token
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("[LOGIN ERROR]", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
