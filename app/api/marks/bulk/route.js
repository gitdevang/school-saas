// app/api/marks/bulk/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Mark from '@/models/Mark';

export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();
    
    const { examTitle, examType, academicYear, subjectName, subjectCategory, studentsData } = body;

    // Basic Validation
    if (!examTitle || !examType || !subjectName || !studentsData || !Array.isArray(studentsData)) {
      return NextResponse.json({ error: "Missing required fields or invalid data." }, { status: 400 });
    }

    // Har bacche ke liye parallel processing chalayenge (Max Speed ke liye)
    const updatePromises = studentsData.map(async (studentData) => {
      // Destructure new fields sent from the frontend
      const { studentId, theoryMarks, practicalMarks, sessionalMarks, maxMarks, grade } = studentData;

      let subjectStatus = "Pass";

      // 1. Calculate Pass/Fail (Numerical Logic)
      if (maxMarks > 0) {
        // Empty strings ko 0 maan kar sum calculate karo
        const theory = theoryMarks ? Number(theoryMarks) : 0;
        const practical = practicalMarks ? Number(practicalMarks) : 0;
        const sessional = sessionalMarks ? Number(sessionalMarks) : 0;

        const totalObtained = theory + practical + sessional;
        const percent = (totalObtained / Number(maxMarks)) * 100;

        // Agar total marks 33% se kam hain, toh Fail
        if (percent < 33) {
          subjectStatus = "Fail";
        }
      } 
      // 2. Calculate Pass/Fail (Grade Logic - Nursery / Co-Scholastic)
      else if (grade) {
        const failingGrades = ['E', 'E1', 'E2', 'FAIL']; // Setup standard failing grades here
        if (failingGrades.includes(grade.toUpperCase())) {
          subjectStatus = "Fail";
        }
      }

      // 3. Prepare the Subject Object
      const newSubjectObj = {
        subjectName,
        subjectCategory: subjectCategory || "Scholastic",
        // Empty string check: Agar input empty hai toh DB mein null save karo, 0 nahi
        theoryMarks: theoryMarks !== "" && theoryMarks != null ? Number(theoryMarks) : null,
        practicalMarks: practicalMarks !== "" && practicalMarks != null ? Number(practicalMarks) : null,
        sessionalMarks: sessionalMarks !== "" && sessionalMarks != null ? Number(sessionalMarks) : null,
        maxMarks: maxMarks !== "" && maxMarks != null ? Number(maxMarks) : null,
        grade: grade || null,
        status: subjectStatus
      };

      // 4. Database operations (Upsert Logic)
      let existingMarkDoc = await Mark.findOne({
        student: studentId,
        examTitle: examTitle,
        academicYear: academicYear || "2026-27"
      });

      if (existingMarkDoc) {
        // Document mil gaya -> Check karo kya current subject pehle se hai?
        const subjectIndex = existingMarkDoc.subjects.findIndex(sub => sub.subjectName === subjectName);

        if (subjectIndex > -1) {
          // Subject hai -> OVERWRITE kar do
          existingMarkDoc.subjects[subjectIndex] = newSubjectObj;
        } else {
          // Subject nahi hai -> PUSH kar do
          existingMarkDoc.subjects.push(newSubjectObj);
        }
        
        await existingMarkDoc.save();

      } else {
        // Bacche ka exam record nahi hai -> NAYA record banao
        await Mark.create({
          student: studentId,
          academicYear: academicYear || "2026-27",
          examType: examType,
          examTitle: examTitle,
          subjects: [newSubjectObj] 
        });
      }
    });

    // Saare bacchon ka data parallel process hone ka wait karo
    await Promise.all(updatePromises);

    return NextResponse.json({ message: `${subjectName} marks saved successfully for ${studentsData.length} students!` }, { status: 200 });

  } catch (error) {
    console.error("Bulk Marks Entry Error:", error);
    return NextResponse.json({ error: "Internal Server Error", details: error.message }, { status: 500 });
  }
}