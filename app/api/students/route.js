// app/api/students/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';

export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();

    // Frontend se aane wale saare fields exact schema ke naam se nikal rahe hain
    const {
      srNumber,
      rollNo,
      fullName,
      dob,
      gender,
      bloodGroup,
      category,
      currentClass,
      section,
      admissionDate,
      isRTE,
      fatherName,
      motherName,
      primaryContact,
      secondaryContact,
      address
    } = body;

    // 1. Basic Validation (Schema rules ke hisaab se required fields)
    if (!fullName || !srNumber || !currentClass || !fatherName || !primaryContact || !dob || !address) {
      return NextResponse.json({ 
        error: "Missing required fields. Please fill all mandatory details." 
      }, { status: 400 });
    }

    // 2. Duplicate SR Number Check
    const existingStudent = await Student.findOne({ srNumber: srNumber.trim() });
    if (existingStudent) {
      return NextResponse.json({ 
        error: `Admission failed! A student named ${existingStudent.fullName} is already registered with SR Number: ${srNumber}.` 
      }, { status: 409 });
    }

    // 3. Create the Student Record (Strictly matching your Mongoose Schema)
    const newStudent = new Student({
      srNumber: srNumber.trim(),
      rollNo: rollNo ? Number(rollNo) : null,
      fullName: fullName.trim(),
      dob: new Date(dob),
      gender: gender || 'Male',
      bloodGroup: bloodGroup || '',
      category: category || 'General',
      currentClass: currentClass.trim(),
      section: section ? section.trim().toUpperCase() : 'A',
      admissionDate: admissionDate ? new Date(admissionDate) : new Date(),
      isRTE: Boolean(isRTE),
      fatherName: fatherName.trim(),
      motherName: motherName?.trim() || 'N/A',
      primaryContact: primaryContact.trim(),
      secondaryContact: secondaryContact?.trim() || '',
      address: address.trim(),
      isActive: true, // Naya bacha always active
      photoUrl: "",
      promotionHistory: [] // Empty array for new admissions
    });

    // 4. Save to Database
    await newStudent.save();

    return NextResponse.json({ 
      message: "Student admitted successfully!", 
      studentId: newStudent._id 
    }, { status: 201 });

  } catch (error) {
    console.error("Admission API Error:", error);
    return NextResponse.json({ 
      error: "Internal Server Error. Please check the logs." 
    }, { status: 500 });
  }
}