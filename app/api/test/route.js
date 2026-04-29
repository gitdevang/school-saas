// Example: app/api/test/route.js
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    await connectToDatabase();
     const user = await User.find({
          classTeacher:"9th-A"
        }).lean();
    return NextResponse.json({ message: 'Database connection successful', user }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Connection failed" }, { status: 500 });
  }
}