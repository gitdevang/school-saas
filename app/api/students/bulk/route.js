// app/api/students/bulk/route.js
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';

export async function POST(req) {
  try {
    // 1. Connection & Session Check
    await connectToDatabase();
    const session = await getServerSession(authOptions);
    // Development ke time session check hata sakte ho agar pareshani ho rahi ho
    if (!session || !['super_admin', 'admin'].includes(session.user?.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const studentsData = await req.json();

    if (!Array.isArray(studentsData) || studentsData.length === 0) {
       return NextResponse.json({ error: 'Data empty or invalid' }, { status: 400 });
    }

    // 2. Data Sanitization (The Magic Step)
    // Excel se aaye strings ko actual Numbers, Dates aur Booleans mein convert karna
    const now = new Date();
    const cleanData = studentsData.map(item => ({
      srNumber: String(item.srNumber).trim(),
      rollNo: Number(item.rollNo) || 0,
      fullName: String(item.fullName).trim(),
      dob: new Date(item.dob),
      gender: String(item.gender).trim(),
      bloodGroup: String(item.bloodGroup).trim(),
      category: String(item.category).trim(),
      currentClass: String(item.currentClass).trim(),
      section: String(item.section).trim(),
      admissionDate: new Date(item.admissionDate),
      // 'TRUE' ya 'true' string ko actual Boolean `true` banayega
      isRTE: String(item.isRTE).toUpperCase() === 'TRUE', 
      fatherName: String(item.fatherName).trim(),
      motherName: String(item.motherName).trim(),
      primaryContact: String(item.primaryContact).trim(),
      secondaryContact: item.secondaryContact ? String(item.secondaryContact).trim() : "",
      address: String(item.address).trim(),
      isActive: String(item.isActive).toUpperCase() === 'TRUE',
      
      // Kyunki hum native driver use kar rahe hain, timestamps manual daalne honge
      createdAt: now,
      updatedAt: now
    }));

    console.log("🔥 Cleaned Sample:", cleanData[0]);

    // 3. Direct Native MongoDB Insert (Bypasses Mongoose Casting Bugs)
    const result = await Student.collection.insertMany(cleanData, { ordered: false });

    console.log(`✅ Success: ${result.insertedCount} records inserted.`);

    return NextResponse.json({ 
      message: 'Bulk upload successful!', 
      insertedCount: result.insertedCount 
    }, { status: 201 });

  } catch (error) {
    console.error('CRITICAL ERROR:', error.name, error.message);
    
    // Agar duplicate SR Number aaya toh MongoDB 'MongoBulkWriteError' phekta hai
    if (error.code === 11000 || error.name === 'MongoBulkWriteError') {
       return NextResponse.json({ 
          message: 'Upload completed, but duplicate SR Numbers were skipped.',
          // error.insertedCount humein batayega kitne naye the jo save ho gaye
          insertedCount: error.insertedCount || 0 
       }, { status: 207 });
    }
    
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}