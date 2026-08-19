import { writeFile } from 'fs/promises';
import path from 'path';
import { NextResponse } from 'next/server';
import fs from 'fs';

export async function POST(request: Request) {
  try {
    const data = await request.formData();
    const file: File | null = data.get('image') as unknown as File;

    if (!file) {
      return NextResponse.json({ success: false, message: 'No file uploaded' }, { status: 400 });
    }

    // สร้างโฟลเดอร์ public/images ถ้ายังไม่มี
    const uploadDir = path.join(process.cwd(), 'public/images');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // ตั้งชื่อไฟล์ใหม่กันชื่อซ้ำ
    const filename = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
    const filePath = path.join(uploadDir, filename);

    // เขียนไฟล์ลงโฟลเดอร์
    await writeFile(filePath, buffer);

    // คืนค่า Path กลับไปให้หน้าบ้าน
    const imagePath = `/images/${filename}`;

    return NextResponse.json({ success: true, imagePath });
  } catch (error) {
    console.error('Upload Error:', error);
    return NextResponse.json({ success: false, message: String(error) }, { status: 500 });
  }
}