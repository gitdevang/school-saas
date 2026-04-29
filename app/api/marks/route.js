// app/api/marks/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Mark from '@/models/Mark';

export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();
    
    const { studentId, academicYear, examType, examTitle, subjects } = body;

    // 1. Basic Validation
    if (!studentId || !examTitle || !subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return NextResponse.json({ 
        error: "Missing required fields. Please provide student ID, Exam Title, and at least one Subject." 
      }, { status: 400 });
    }

    // 2. Data Processing & Auto-Status Calculation
    let overallFinalStatus = "Pass"; // Default pass maan kar chalte hain

    const processedSubjects = subjects.map(sub => {
      let subjectStatus = "Pass";

      // Case A: Marks-based subject
      if (sub.maxMarks > 0 && sub.theoryMarks !== null) {
        const percent = (Number(sub.theoryMarks) / Number(sub.maxMarks)) * 100;
        // Agar 33% se kam hai, toh subject mein fail aur overall bhi fail
        if (percent < 33) {
          subjectStatus = "Fail";
          overallFinalStatus = "Fail";
        }
      } 
      // Case B: Grade-based subject (Nursery/LKG)
      else if (sub.grade) {
        const failingGrades = ['E', 'E1', 'E2', 'Fail']; // Standard failing grades
        if (failingGrades.includes(sub.grade.toUpperCase())) {
          subjectStatus = "Fail";
          overallFinalStatus = "Fail";
        }
      }

      return {
        subjectName: sub.subjectName,
        subjectCategory: sub.subjectCategory || "Scholastic",
        theoryMarks: sub.theoryMarks !== "" ? Number(sub.theoryMarks) : null,
        maxMarks: sub.maxMarks !== "" ? Number(sub.maxMarks) : null,
        grade: sub.grade || null,
        status: subjectStatus
      };
    });

    // 3. Create and Save the Record
    const newReportCard = new Mark({
      student: studentId,
      academicYear: academicYear || "2026-27", // Current default session
      examType: examType, 
      examTitle: examTitle,
      subjects: processedSubjects,
      finalStatus: overallFinalStatus
    });

    await newReportCard.save();

    return NextResponse.json({ 
      message: "Report card generated successfully!", 
      data: newReportCard 
    }, { status: 201 });

  } catch (error) {
    console.error("Error creating report card:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}