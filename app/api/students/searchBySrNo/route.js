import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Fee from '@/models/Fee';

export async function GET(req) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const sr = searchParams.get('sr');

    if (!sr || sr.trim().length === 0) {
      return Response.json({ error: 'SR Number is required' }, { status: 400 });
    }

    // 1. Fetch Student
    const student = await Student.findOne({ 
      srNumber: sr.trim(), 
      isActive: true 
    })
    .select('_id fullName fatherName motherName currentClass section')
    .lean();

    if (!student) {
      return Response.json({ error: 'Student not found' }, { status: 404 });
    }

    // ===================================================================
    // 2. FETCH *ALL* FEES (To know what's Paid, and to find Base Amount)
    // ===================================================================
    const allFees = await Fee.find({
      student: student._id
      // Removed status filter, because we need to see 'Paid' quarters too
    })
    .select('feeCycle status totalAmount lateFeeApplied discount payments')
    .lean();

    // ===================================================================
    // 3. SMART QUARTER INJECTION LOGIC
    // ===================================================================
    const STANDARD_CYCLES = ['Quarter-1', 'Quarter-2', 'Quarter-3', 'Quarter-4'];
    const pendingFees = [];

    // Find the standard fee amount for this student (Usually the max totalAmount from existing records)
    // Agar Q1 bani hai, toh Q2 ka amount bhi wahi hoga. Fallback to 0 if completely new.
    const baseFeeAmount = allFees.length > 0 
      ? Math.max(...allFees.map(f => f.totalAmount)) 
      : 0;

    STANDARD_CYCLES.forEach(cycle => {
      const existingRecord = allFees.find(f => f.feeCycle === cycle);

      if (existingRecord) {
        if (existingRecord.status !== 'Paid') {
          const totalPaid = (existingRecord.payments || []).reduce((sum, p) => sum + p.paidAmount, 0);
          const amountWithLate = existingRecord.totalAmount + (existingRecord.lateFeeApplied || 0) - (existingRecord.discount || 0);
          const dueAmount = Math.max(0, amountWithLate - totalPaid);

          if (dueAmount > 0) {
            pendingFees.push({ 
              feeCycle: cycle, 
              dueAmount: dueAmount,
              feeId: existingRecord._id, // Add feeId
              baseAmount: existingRecord.totalAmount // Add baseAmount
            });
          }
        }
      } else {
        if (baseFeeAmount > 0) {
          pendingFees.push({ 
            feeCycle: cycle, 
            dueAmount: baseFeeAmount,
            feeId: `NEW_${cycle}`, // Identifier for new fee
            baseAmount: baseFeeAmount
          });
        }
      }
    });

    // BUILD RESPONSE MEIN studentId ADD KARO
    const responseData = {
      studentId: student._id, // <-- YE ADD KARNA HAI
      name: student.fullName,
      fatherName: student.fatherName || 'N/A',
      motherName: student.motherName || 'N/A',
      class: student.currentClass,
      section: student.section || 'A',
      pendingFees: pendingFees
    };

    return Response.json(responseData, {status: 200});

  } catch (error) {
    console.error('Find by SR API Error:', error);
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}