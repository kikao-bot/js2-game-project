import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // ปรับ path ตามโครงสร้างโปรเจกต์ของคุณ
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: "Missing username or password" },
        { status: 400 }
      );
    }

    // เช็กว่ามี Username นี้ในระบบหรือยัง
    const existingUser = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Username already exists" },
        { status: 400 }
      );
    }

    // Hash รหัสผ่าน (ความเร็วมาตรฐาน 10 rounds ไม่หน่วงเครื่อง)
    const hashedPassword = await bcrypt.hash(password, 10);

    // บันทึก User ใหม่ลง Database (กำหนด role เริ่มต้นเป็น USER)
    const newUser = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        role: "USER",
      },
    });

    return NextResponse.json(
      { message: "User registered successfully", userId: newUser.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}