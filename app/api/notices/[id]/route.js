// app/api/notices/[id]/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Notice from '@/models/Notice';

// ==========================================
// 3. UPDATE NOTICE (PUT)
// ==========================================
export async function PUT(req, { params }) {
  try {
    await connectToDatabase();
    const resolvedParams = await params;
    const { id } = resolvedParams; // Notice ID from URL
    const body = await req.json();
    const { userId, userRole, title, content, targetClasses, isUrgent, attachmentUrl } = body;

    // Find the notice
    const notice = await Notice.findById(id);
    if (!notice) return NextResponse.json({ error: "Notice not found" }, { status: 404 });

    // --- OWNERSHIP CHECK ---
    // Only the creator OR the principal can edit a notice
    if (notice.postedBy.toString() !== userId && userRole !== 'principal') {
      return NextResponse.json({ error: "You don't have permission to edit this notice" }, { status: 403 });
    }

    // Update fields (excluding targetAudience to keep things simple and prevent privilege escalation)
    if (title) notice.title = title;
    if (content) notice.content = content;
    if (targetClasses && notice.targetAudience === 'Specific Classes') notice.targetClasses = targetClasses;
    if (typeof isUrgent === 'boolean') notice.isUrgent = isUrgent;
    if (attachmentUrl !== undefined) notice.attachmentUrl = attachmentUrl;

    await notice.save();

    return NextResponse.json({ message: "Notice updated successfully", notice }, { status: 200 });

  } catch (error) {
    console.error("PUT Notice Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// ==========================================
// 4. DELETE NOTICE (DELETE)
// ==========================================
export async function DELETE(req, { params }) {
  try {
    await connectToDatabase();
    const resolvedParams = await params;
    const { id } = resolvedParams;

    // In Next.js App Router, we extract query params from the URL even for DELETE
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');

    if (!userId || !userRole) {
        return NextResponse.json({ error: "Unauthorized request" }, { status: 401 });
    }

    const notice = await Notice.findById(id);
    if (!notice) return NextResponse.json({ error: "Notice not found" }, { status: 404 });

    // --- OWNERSHIP CHECK ---
    if (notice.postedBy.toString() !== userId && userRole !== 'admin') {
      return NextResponse.json({ error: "You don't have permission to delete this notice" }, { status: 403 });
    }

    await Notice.findByIdAndDelete(id);

    return NextResponse.json({ message: "Notice deleted successfully!" }, { status: 200 });

  } catch (error) {
    console.error("DELETE Notice Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}