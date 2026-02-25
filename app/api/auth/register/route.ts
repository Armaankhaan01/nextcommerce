import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { signToken, createAuthResponse } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";
import { ZodError } from "zod";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, password } = registerSchema.parse(body);

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      return Response.json({ error: "Email already registered" }, { status: 409 });
    }

    const user = await User.create({ name, email, password });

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
      token,
      201
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("[REGISTER ERROR]", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
