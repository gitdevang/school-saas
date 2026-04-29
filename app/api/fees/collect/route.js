// app/api/fees/collect/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Fee from '@/models/Fee';

export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { studentId, feeId, feeCycle, baseAmount, paidAmount, paymentMode, receiptNumber, remarks } = body;

    // Validation
    if (!feeId || !paidAmount || !paymentMode || !receiptNumber) {
      return NextResponse.json({ error: "Required fields are missing." }, { status: 400 });
    }

    let feeDoc;

    // ==========================================
    // ON-THE-FLY CREATION LOGIC
    // ==========================================
    if (feeId.startsWith('NEW_')) {
      // Naya record banana hai
      feeDoc = new Fee({
        student: studentId,
        academicYear: '2026-2027', // Standard session
        feeCycle: feeCycle,
        dueDate: new Date(new Date().setMonth(new Date().getMonth() + 1)), // Next month arbitrary due date
        totalAmount: Number(baseAmount),
        status: 'Pending',
        payments: []
      });
      // isko abhi save nahi kar rahe, payments push hone ke baad ek saath karenge
    } else {
      // Purana record dhoondhna hai
      feeDoc = await Fee.findById(feeId);
      if (!feeDoc) return NextResponse.json({ error: "Fee record not found." }, { status: 404 });
    }

    // Payment Logic...
    const alreadyPaid = feeDoc.payments?.reduce((sum, p) => sum + (p.paidAmount || 0), 0) || 0;
    const netDue = feeDoc.totalAmount - alreadyPaid;

    if (Number(paidAmount) > netDue) {
      return NextResponse.json({ error: `Overpayment blocked. Pending is ₹${netDue}.` }, { status: 400 });
    }

    feeDoc.payments.push({
      receiptNumber,
      paidAmount: Number(paidAmount),
      paymentMode,
      date: new Date()
    });

    // Status Update
    const newTotalPaid = alreadyPaid + Number(paidAmount);
    if (newTotalPaid >= feeDoc.totalAmount) feeDoc.status = 'Paid';
    else if (newTotalPaid > 0) feeDoc.status = 'Partial';

    if (remarks) feeDoc.remarks = feeDoc.remarks ? `${feeDoc.remarks} | ${remarks}` : remarks;

    // Naya ho ya purana, final save yahan hoga!
    await feeDoc.save();

    return NextResponse.json({ message: "Fee collected successfully!", status: feeDoc.status, feeId: feeDoc._id }, { status: 200 });

  } catch (error) {
    console.error("Fee Collection Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}