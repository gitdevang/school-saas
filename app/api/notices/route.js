// app/api/notices/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Notice from '@/models/Notice';
import User from '@/models/User'; // User model jisme teacher ki classes hoti hain

// ==========================================
// 1. CREATE A NEW NOTICE (POST)
// ==========================================
// app/api/notices/route.js (POST Function snippet)
export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { userId, userRole, title, content, targetAudience, targetClasses, isUrgent, attachmentUrl } = body;

    if (!userId || !userRole || !title || !content) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    let finalTargetAudience = targetAudience || 'All';
    let finalTargetClasses = targetClasses || [];

    // --- ROLE BASED SECURITY CHECK ---
    if (userRole === 'teacher') {
      finalTargetAudience = 'Specific Classes'; // Force audience type

      if (!Array.isArray(finalTargetClasses) || finalTargetClasses.length === 0) {
        return NextResponse.json({ error: "Please select at least one target class" }, { status: 400 });
      }

      const teacher = await User.findById(userId).lean();
      if (!teacher) return NextResponse.json({ error: "Teacher not found" }, { status: 404 });

      const allowedClasses = new Set();
      if (teacher.classTeacher) allowedClasses.add(teacher.classTeacher.split('-')[0]);
      if (teacher.managedClasses) {
        teacher.managedClasses.forEach(cls => {
          const clsName = typeof cls === 'string' ? cls.split('-')[0] : cls.className;
          allowedClasses.add(clsName);
        });
      }

      const unauthorizedClasses = finalTargetClasses.filter(c => !allowedClasses.has(c));
      if (unauthorizedClasses.length > 0) {
        return NextResponse.json({ error: `Unauthorized to send notices to: ${unauthorizedClasses.join(', ')}` }, { status: 403 });
      }

    } else if (userRole === 'clerk') {
      return NextResponse.json({ error: "Clerks/Admins are not allowed to send notices" }, { status: 403 });

    } else if (userRole === 'admin') {
      // Principal explicit validation
      if (!['All', 'Specific Classes', 'Teachers Only'].includes(finalTargetAudience)) {
        return NextResponse.json({ error: "Invalid target audience" }, { status: 400 });
      }
      if (finalTargetAudience === 'Specific Classes' && (!Array.isArray(finalTargetClasses) || finalTargetClasses.length === 0)) {
        return NextResponse.json({ error: "Please specify target classes" }, { status: 400 });
      }
    }

    // --- SAVE TO DB ---
    const newNotice = await Notice.create({
      title,
      content,
      postedBy: userId,
      targetAudience: finalTargetAudience,
      targetClasses: finalTargetAudience === 'Specific Classes' ? finalTargetClasses : [],
      isUrgent: isUrgent || false,
      attachmentUrl
    });

    return NextResponse.json({ message: "Notice published successfully!", notice: newNotice }, { status: 201 });

  } catch (error) {
    console.error("POST Notice Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// ==========================================
// 2. FETCH NOTICES (GET)
// ==========================================
export async function GET(req) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');

    if (!userId || !userRole) {
      return NextResponse.json({ error: "Missing user identification" }, { status: 400 });
    }

    let query = {};

    if (userRole === 'admin') {
      // Principal sees everything
      query = {};
    } else if (userRole === 'teacher') {
      // Get teacher's classes to filter relevant notices
      const teacher = await User.findById(userId).lean();
      if (!teacher) return NextResponse.json({ error: "Teacher not found" }, { status: 404 });

      const myClasses = [];
      if (teacher.classTeacher) myClasses.push(teacher.classTeacher.split('-')[0]);
      if (teacher.managedClasses) {
        teacher.managedClasses.forEach(cls => {
          myClasses.push(typeof cls === 'string' ? cls.split('-')[0] : cls.className);
        });
      }

      // Teacher logic:
      // 1. Notices they posted themselves
      // 2. Notices for 'All'
      // 3. Notices for 'Teachers Only'
      // 4. Notices targeted to their specific classes
      query = {
        $or: [
          { postedBy: userId },
          { targetAudience: 'All' },
          { targetAudience: 'Teachers Only' },
          {
            targetAudience: 'Specific Classes',
            targetClasses: { $in: myClasses }
          }
        ]
      };
    }

    // Fetch and sort by newest first (limit to 30 for performance)
    const notices = await Notice.find(query)
      .populate('postedBy', 'fullName name role managedClasses')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return NextResponse.json(notices, { status: 200 });

  } catch (error) {
    console.error("GET Notices Error:", error);
    return NextResponse.json({ error: "Failed to fetch notices" }, { status: 500 });
  }
}