import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const dbUsername = process.env.KHOKHA;
const DBPassword = process.env.PASSWORD;
const JWT_SECRET = process.env.JWT_SECRET || "mysecretkey"; // لازم تحطه في env

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  if (username !== dbUsername || password !== DBPassword) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  // إنشاء التوكن صالح لمدة 24 ساعة
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: "24h" });

  const response = NextResponse.json({
    message: "Login successful",
    token,
  });

  // إضافة الكوكيز لمدة 24 ساعة
  response.cookies.set("token", token, {
    httpOnly: true,
    secure: true, // مهم لو على https
    sameSite: "lax",
    maxAge: 60 * 60 * 24, // 24 ساعة
    path: "/",
  });

  return response;
}
