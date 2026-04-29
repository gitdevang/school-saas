// app/api/teacher/dashboard/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Attendance from '@/models/Attendance';
import Mark from '@/models/Mark';
import User from '@/models/User'; // YA FIR jo bhi tera Teacher ka model naam hai (e.g. Teacher)

export async function POST(req) {
  try {
    await connectToDatabase();
    const { userId } = await req.json();

    if (!userId) return NextResponse.json({ error: "Missing User ID" }, { status: 400 });

    // ==========================================
    // 1. FETCH TEACHER PROFILE
    // ==========================================
    const teacher = await User.findById(userId).lean(); 
    
    if (!teacher) return NextResponse.json({ error: "Teacher not found" }, { status: 404 });

    const teacherName = teacher.fullName || teacher.name || "Teacher";
    const managedClasses = teacher.managedClasses || [];
    const classTeacher = teacher.classTeacher || null;

    // ==========================================
    // 2. PARSE CLASSES & FETCH STUDENTS
    // ==========================================
    const classFilters = managedClasses.map(cls => {
      const clsString = typeof cls === 'string' ? cls : `${cls.className}-${cls.section}`;
      const [currentClass, section] = clsString.split('-');
      return { currentClass, section };
    });

    const students = await Student.find({
      $or: classFilters.length > 0 ? classFilters : [{ currentClass: "None" }],
      isActive: true
    }).select('fullName currentClass section rollNo dob').lean();

    const myStudents = students.map(s => ({
      id: s._id.toString(),
      name: s.fullName,
      class: `${s.currentClass}-${s.section}`,
      roll: s.rollNo || "N/A"
    }));

    // ==========================================
    // 3. CALCULATE BIRTHDAYS
    // ==========================================
    const today = new Date();
    const todayMonth = today.getMonth();
    const todayDate = today.getDate();

    const todaysBirthdays = students
      .filter(s => {
        if (!s.dob) return false;
        const dob = new Date(s.dob);
        return dob.getMonth() === todayMonth && dob.getDate() === todayDate;
      })
      .map(s => `${s.fullName} (${s.currentClass}-${s.section})`);

    // ==========================================
    // 4. CALCULATE PENDING ACTIONS
    // ==========================================
    const pendingActions = [];

    // Action A: Class Teacher Attendance Check
    if (classTeacher) {
      const [ctClass, ctSection] = classTeacher.split('-');
      const today = new Date().toLocaleDateString('en-CA');

      const attendanceDone = await Attendance.findOne({
        currentClass: ctClass,
        section: ctSection,
        date: today,
      }).lean();

      if (!attendanceDone) {
        pendingActions.push({
          type: "attendance",
          class: classTeacher,
          message: "Attendance pending for today",
          priority: "high"
        });
      }
    }

    // Action B: Pending Marks Lock Check
    const studentIds = students.map(s => s._id);
    if (studentIds.length > 0) {
      const unlockedMarks = await Mark.find({
        student: { $in: studentIds },
        isLocked: false
      }).select('examTitle').lean();

      if (unlockedMarks.length > 0) {
        pendingActions.push({
          type: "marks",
          class: "Multiple",
          message: `${unlockedMarks[0].examTitle} Marks lock pending`,
          priority: "medium"
        });
      }
    }

    const absentees = await Attendance.find({currentClass: classTeacher.split('-')[0],
        section: classTeacher.split('-')[1],
        date: today}).select('absentees').lean();

    // ==========================================
    // SEND ALL DATA TO FRONTEND
    // ==========================================
    return NextResponse.json({
      teacherName,
      myStudents,
      todaysBirthdays,
      absentees,
      pendingActions
    }, { status: 200 });

  } catch (error) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json({ error: "Failed to load dashboard data" }, { status: 500 });
  }
}