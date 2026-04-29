// app/api/marks/audit/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Mark from '@/models/Mark';
import AcademicSetup from '@/models/AcademicSetup';

export async function GET(req) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);

    const className = searchParams.get('className'); // e.g., "10th"
    const section = searchParams.get('section');     // e.g., "A"
    const examType = searchParams.get('examType');   // e.g., "FA"
    const examTitle = searchParams.get('examTitle'); // e.g., "FA-1"
    
    if (!className || !section || !examType || !examTitle) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // ==========================================
    // THE TYPO-PROOF REGEX ENGINE 🪄
    // ==========================================
    // Step 1: Remove spaces and hyphens, make lowercase (e.g., "FA - 1" -> "fa1")
    const sanitizedTitle = examTitle.replace(/[\s-]/g, '').toLowerCase();
    
    // Step 2: Create flexible pattern (e.g., "fa1" -> "f[\s-]*a[\s-]*1")
    const flexibleRegexString = sanitizedTitle.split('').join('[\\s-]*');
    
    // Step 3: Compile into Case-Insensitive Regex
    const titleRegex = new RegExp(`^${flexibleRegexString}$`, 'i');

    // 1. Expected Subjects nikalo (Master Data se)
    const academicConfig = await AcademicSetup.findOne({ className }).lean();
    if (!academicConfig) {
      return NextResponse.json({ error: "Academic Setup not found for this class." }, { status: 404 });
    }
    const expectedSubjects = academicConfig.subjects;

    // 2. Us class ke saare active bacche nikalo
    const students = await Student.find({ currentClass: className, section, isActive: true })
      .select('rollNo fullName')
      .sort({ rollNo: 1 })
      .lean();

    // 3. Un bacchon ke is exam ke marks nikalo (Regex ke sath)
    const studentIds = students.map(s => s._id);
    const marksData = await Mark.find({
      student: { $in: studentIds },
      examType: examType,
      examTitle: { $regex: titleRegex } // Magic happens here!
    }).lean();

    // 4. Data ko UI-friendly format mein map karo
    const auditGrid = students.map(student => {
      // Bacche ka report card dhoondo
      const studentMarkDoc = marksData.find(m => m.student.toString() === student._id.toString());
      
      // Agar document mila, toh uske 'subjects' array se subjectNames ki list nikal lo
      const submittedSubjects = studentMarkDoc ? studentMarkDoc.subjects.map(sub => sub.subjectName) : [];

      return {
        studentId: student._id.toString(),
        rollNo: student.rollNo,
        name: student.fullName,
        submittedSubjects: submittedSubjects 
      };
    });

    return NextResponse.json({ 
      expectedSubjects, 
      auditGrid,
      totalStudents: students.length
    }, { status: 200 });

  } catch (error) {
    console.error("Audit GET Error:", error);
    return NextResponse.json({ error: "Failed to load audit data" }, { status: 500 });
  }
}