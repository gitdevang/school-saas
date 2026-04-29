// app/api/marks/lock/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Mark from '@/models/Mark';

export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { className, section, examType, examTitle, academicYear } = body;

    // 1. Get Students
    const students = await Student.find({ currentClass: className, section, isActive: true }).lean();
    const studentIds = students.map(s => s._id);

    // 2. Fetch all unlocked mark documents for this class & exam
    const marks = await Mark.find({
      student: { $in: studentIds },
      examType: examType,
      examTitle: examTitle,
      academicYear: academicYear || "2026-27",
      isLocked: false // Sirf unhe uthao jo abhi lock nahi hue
    });

    // 3. Loop and Calculate Final Totals before Locking
    const lockPromises = marks.map(async (markDoc) => {
      let grandTotalObtained = 0;
      let grandTotalMax = 0;
      let hasFailedSubject = false;

      // Calculate totals from subjects array
      markDoc.subjects.forEach(sub => {
        if (sub.maxMarks) {
          grandTotalMax += sub.maxMarks;
          grandTotalObtained += (sub.theoryMarks || 0) + (sub.practicalMarks || 0) + (sub.sessionalMarks || 0);
        }
        if (sub.status === "Fail") hasFailedSubject = true;
      });

      // Update calculations
      if (grandTotalMax > 0) {
        markDoc.totalPercentage = Number(((grandTotalObtained / grandTotalMax) * 100).toFixed(2));
        markDoc.finalStatus = hasFailedSubject ? "Fail" : "Pass";
      }

      // THE MAGIC LOCK
      markDoc.isLocked = true;
      
      await markDoc.save();
    });

    await Promise.all(lockPromises);

    return NextResponse.json({ message: "Report cards successfully calculated and LOCKED! 🔒" }, { status: 200 });

  } catch (error) {
    console.error("Locking Error:", error);
    return NextResponse.json({ error: "Failed to lock records" }, { status: 500 });
  }
}