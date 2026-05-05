import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Fee from '@/models/Fee';

export async function GET(req) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const sr = searchParams.get('sr');

    if (!sr || sr.trim().length === 0) {
      return NextResponse.json({ error: 'SR Number is required' }, { status: 400 });
    }

    // ==========================================
    // 1. FETCH STUDENT DETAILS (Added motherName back)
    // ==========================================
    const student = await Student.findOne({ 
      srNumber: sr.trim(), 
      isActive: true 
    })
    .select('_id fullName srNumber currentClass section fatherName motherName')
    .lean();

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    // ==========================================
    // 2. FETCH ALL FEES (Added .select back for performance)
    // ==========================================
    const allFees = await Fee.find({
      student: student._id
    })
    .select('_id feeCycle status totalAmount lateFeeApplied discount payments')
    .lean();

    // ==========================================
    // 3. THE SMART CALCULATOR
    // ==========================================
    const STANDARD_CYCLES = ['Quarter-1', 'Quarter-2', 'Quarter-3', 'Quarter-4'];
    
    let ledgerSummary = { totalFee: 0, totalPaid: 0, totalDue: 0, quarters: [] };
    let pendingFees = [];
    let history = [];

    const baseFeeAmount = allFees.length > 0 
      ? Math.max(...allFees.map(f => f.totalAmount || 0)) 
      : 0;

    STANDARD_CYCLES.forEach(cycle => {
      const existingRecord = allFees.find(f => f.feeCycle === cycle);
      
      let cycleTotal = 0;
      let cyclePaid = 0;
      let cycleDue = 0;
      let cycleStatus = 'Pending';
      let feeId = `NEW_${cycle}`;

      if (existingRecord) {
        feeId = existingRecord._id.toString();
        
        cycleTotal = existingRecord.totalAmount + (existingRecord.lateFeeApplied || 0) - (existingRecord.discount || 0);
        cyclePaid = (existingRecord.payments || []).reduce((sum, p) => sum + p.paidAmount, 0);
        cycleDue = Math.max(0, cycleTotal - cyclePaid);
        
        if (cycleDue === 0) cycleStatus = 'Paid';
        else if (cyclePaid > 0) cycleStatus = 'Partial';
        else cycleStatus = 'Pending';

      } else {
        cycleTotal = baseFeeAmount;
        cyclePaid = 0;
        cycleDue = baseFeeAmount;
        cycleStatus = 'Pending';
      }

      ledgerSummary.totalFee += cycleTotal;
      ledgerSummary.totalPaid += cyclePaid;
      ledgerSummary.totalDue += cycleDue;

      ledgerSummary.quarters.push({
        cycle: cycle,
        total: cycleTotal,
        paid: cyclePaid,
        due: cycleDue,
        status: cycleStatus
      });

      if (cycleDue > 0) {
        pendingFees.push({
          feeCycle: cycle,
          dueAmount: cycleDue,
          feeId: feeId,
          baseAmount: existingRecord ? existingRecord.totalAmount : baseFeeAmount
        });
      }
    });

    // ==========================================
    // 4. GENERATE HISTORY (Moved outside loop to catch ALL fees)
    // ==========================================
    allFees.forEach(fee => {
      if (fee.payments && fee.payments.length > 0) {
        fee.payments.forEach(payment => {
          history.push({
            feeId: fee._id.toString(),
            receiptNumber: payment.receiptNumber,
            feeCycle: fee.feeCycle,
            paidAmount: payment.paidAmount,
            paymentMode: payment.paymentMode,
            date: payment.date
          });
        });
      }
    });

    history.sort((a, b) => new Date(b.date) - new Date(a.date));

    // ==========================================
    // 5. BUILD & SEND FINAL RESPONSE
    // ==========================================
    const responseData = {
      studentId: student._id,
      name: student.fullName,
      srNo: student.srNumber,
      class: student.currentClass,
      section: student.section || 'A',
      fatherName: student.fatherName || 'N/A',
      motherName: student.motherName || 'N/A', // Added back
      pendingFees: pendingFees,
      history: history,
      ledgerSummary: ledgerSummary
    };

    console.log('API /findBySr Response:', responseData.ledgerSummary);

    return NextResponse.json(responseData, { 
      status: 200,
      headers: { 
        'Cache-Control': 'no-store, max-age=0' 
      }
    });

  } catch (error) {
    console.error('API /findBySr Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}