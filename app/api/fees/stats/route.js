import connectToDatabase from '@/lib/mongodb';
import Fee from '@/models/Fee';
import Student from '@/models/Student'; // Zaroori hai lookup (populate) ke liye

export async function GET(req) {
  try {
    await connectToDatabase();

    // 1. Time Boundaries for "Today"
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // ==========================================
    // A. FETCH TODAY'S FEES & RECENT TRANSACTIONS
    // ==========================================
    const recentFees = await Fee.find({
      "payments.date": { $gte: startOfDay, $lte: endOfDay }
    }).populate({ path: 'student', select: 'fullName currentClass section' }).lean();

    let todayCash = 0;
    let todayUPI = 0;
    let todayBank = 0;
    let receiptCount = 0;
    let recentTxns = [];

    recentFees.forEach(fee => {
      fee.payments.forEach(payment => {
        const pDate = new Date(payment.date);
        // Sirf aaj ki payments check karni hai (kyunki array mein purani payment bhi ho sakti hai)
        if (pDate >= startOfDay && pDate <= endOfDay) {
          if (payment.paymentMode === 'Cash') todayCash += payment.paidAmount;
          if (payment.paymentMode === 'UPI') todayUPI += payment.paidAmount;
          if (payment.paymentMode === 'Bank') todayBank += payment.paidAmount;
          receiptCount++;

          recentTxns.push({
            id: payment.receiptNumber,
            name: fee.student?.fullName || 'Unknown Student',
            class: `${fee.student?.currentClass}-${fee.student?.section || 'A'}`,
            amount: payment.paidAmount,
            mode: payment.paymentMode,
            time: pDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            rawDate: pDate // Sorting ke liye
          });
        }
      });
    });

    const todayTotal = todayCash + todayUPI + todayBank;
    
    // Sort transactions by time (newest first) and get top 5
    recentTxns.sort((a, b) => b.rawDate - a.rawDate);
    const liveFeed = recentTxns.slice(0, 5);

    // ==========================================
    // B. Q1 DUES RADAR (April - June)
    // ==========================================
    // Hum sirf Q1 ka raw data uthayenge academic year 2026-2027 ka
    const q1Fees = await Fee.find({ feeCycle: 'Quarter-1' }).lean();
    
    let q1TotalExpected = 0;
    let q1TotalCollected = 0;

    q1Fees.forEach(fee => {
      const expected = fee.totalAmount + (fee.lateFeeApplied || 0) - (fee.discount || 0);
      const paid = (fee.payments || []).reduce((sum, p) => sum + p.paidAmount, 0);
      q1TotalExpected += expected;
      q1TotalCollected += paid;
    });

    const q1Pending = Math.max(0, q1TotalExpected - q1TotalCollected);
    const q1CollectedPercent = q1TotalExpected > 0 ? Math.round((q1TotalCollected / q1TotalExpected) * 100) : 0;

    // ==========================================
    // C. SEND FINAL RESPONSE
    // ==========================================
    return Response.json({
      todayCollection: {
        total: todayTotal,
        cash: todayCash,
        upi: todayUPI,
        receipts: receiptCount
      },
      quarterStats: {
        collected: q1CollectedPercent,
        pendingAmount: q1Pending
      },
      recentTransactions: liveFeed
    }, {status: 200});

  } catch (error) {
    console.error("Dashboard Stats API Error:", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}