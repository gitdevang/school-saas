// app/api/attendance/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Attendance from '@/models/Attendance';

// GET: Baccho ki list aur us din ki attendance dono ek sath layega
export async function GET(req) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get('date');
    const className = searchParams.get('className');
    const section = searchParams.get('section');

    if (!dateStr || !className || !section) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // 1. Parallel Fetching for Max Speed (Students & Existing Attendance)
    const [students, existingAttendance] = await Promise.all([
      Student.find({ currentClass: className, section: section, isActive: true })
             .select('rollNo fullName')
             .sort({ rollNo: 1 })
             .lean(),
      Attendance.findOne({ date: new Date(dateStr), className, section }).lean()
    ]);

    // 2. Data Mapping (Tinder-logic ready payload)
    const formattedStudents = students.map(student => {
      let currentStatus = "Present";

      if (existingAttendance) {
        // Agar pehle se absent/leave mark hai, toh wo status assign karo
        const isAbsent = existingAttendance.absentees.some(id => id.toString() === student._id.toString());
        const isLeave = existingAttendance.onLeave.some(id => id.toString() === student._id.toString());
        
        if (isAbsent) currentStatus = "Absent";
        if (isLeave) currentStatus = "Leave";
      }

      return {
        _id: student._id.toString(),
        rollNo: student.rollNo,
        name: student.fullName,
        status: currentStatus
      };
    });

    return NextResponse.json({ students: formattedStudents, existingRecordId: existingAttendance?._id });

  } catch (error) {
    console.error("Attendance GET Error:", error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}

// POST: Save or Update Attendance (Upsert)
export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { date, className, section, absentees, onLeave, markedBy } = body;
    console.log("Received Attendance Data:", body);

    // "upsert: true" ka magic: Agar record nahi hai toh naya banayega, hai toh update karega
    const result = await Attendance.findOneAndUpdate(
      { date: date, currentClass:className, section }, // Search criteria
      { 
        $set: { 
          absentees, 
          onLeave:onLeave, 
          markedBy: markedBy || null // Abhi auth nahi hai toh null
        } 
      },
      { new: true, upsert: true } // Upsert magic!
    );

    return NextResponse.json({ message: "Attendance saved successfully!", record: result }, { status: 200 });

  } catch (error) {
    console.error("Attendance POST Error:", error);
    return NextResponse.json({ error: "Failed to save attendance" }, { status: 500 });
  }
}