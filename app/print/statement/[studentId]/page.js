import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Fee from '@/models/Fee';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import StatementClientEngine from './StatementClientEngine';

export default async function StatementPrintPage({ params }) {
  await connectToDatabase();
  
  const {studentId} = await params;
  const student = await Student.findById(studentId).lean();

  if (!student) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <h1 className="text-2xl font-black text-gray-800">Student Not Found</h1>
        <Link href="/students" className="mt-5 bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2">
          <ArrowLeft size={18} /> Back to Students
        </Link>
      </div>
    );
  }

  const allFees = await Fee.find({ student: studentId }).lean();

  // 1. Virtual Injection Setup
  const STANDARD_CYCLES = ['Quarter-1', 'Quarter-2', 'Quarter-3', 'Quarter-4'];
  const baseFeeAmount = allFees.length > 0 ? Math.max(...allFees.map(f => f.totalAmount || 0)) : 0;

  let annualExpected = 0;
  let totalPaid = 0;
  let currentPayable = 0;
  let upcomingDues = 0;
  let history = [];

  // 2. Determine Current Active Cycle based on Month (Assuming Apr start)
  const currentMonth = new Date().getMonth() + 1; 
  let activeCycleIndex = 0;
  if (currentMonth >= 4 && currentMonth <= 6) activeCycleIndex = 0; // Apr-Jun (Q1)
  else if (currentMonth >= 7 && currentMonth <= 9) activeCycleIndex = 1; // Jul-Sep (Q2)
  else if (currentMonth >= 10 && currentMonth <= 12) activeCycleIndex = 2; // Oct-Dec (Q3)
  else activeCycleIndex = 3; // Jan-Mar (Q4)

  // 3. Smart Calculation Logic
  STANDARD_CYCLES.forEach((cycle, index) => {
    const existingRecord = allFees.find(f => f.feeCycle === cycle);
    let cycleTotal = baseFeeAmount;
    let cyclePaid = 0;
    let cycleDue = baseFeeAmount;

    if (existingRecord) {
      cycleTotal = existingRecord.totalAmount + (existingRecord.lateFeeApplied || 0) - (existingRecord.discount || 0);
      cyclePaid = (existingRecord.payments || []).reduce((sum, p) => sum + p.paidAmount, 0);
      cycleDue = Math.max(0, cycleTotal - cyclePaid);

      if (existingRecord.payments) {
        existingRecord.payments.forEach(payment => {
          history.push({
            dateObj: new Date(payment.date),
            receiptNo: payment.receiptNumber,
            cycle: cycle,
            mode: payment.paymentMode,
            amount: payment.paidAmount
          });
        });
      }
    }

    annualExpected += cycleTotal;
    totalPaid += cyclePaid;

    // The Magic: Split dues into 'Payable Now' vs 'Upcoming'
    const isUpcoming = index > activeCycleIndex;
    
    if (cycleDue > 0) {
      if (isUpcoming) upcomingDues += cycleDue;
      else currentPayable += cycleDue;
    }
  });

  history.sort((a, b) => a.dateObj - b.dateObj);
  const formattedHistory = history.map(h => ({
    date: h.dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    receiptNo: h.receiptNo,
    cycle: h.cycle,
    mode: h.mode,
    amount: h.amount
  }));

  const statementData = {
    schoolName: "Saraswati Vidya Mandir",
    schoolAddress: "10A, Vaishali Nagar, Subhash Chowk, Jaipur - 302021",
    schoolPhone: "+91 98765 43210",
    academicYear: allFees[0]?.academicYear || "2026-27",
    
    studentName: student.fullName,
    srNo: student.srNumber,
    classSec: `${student.currentClass} - ${student.section || 'A'}`,
    fatherName: student.fatherName || "N/A",
    
    totalFee: annualExpected,
    totalPaid: totalPaid,
    currentPayable: currentPayable,
    upcomingDues: upcomingDues,
    history: formattedHistory,
    
    generatedOn: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute:'2-digit' })
  };

  return (
    <div className="min-h-screen bg-gray-200 pb-20">
      <div className="bg-white border-b border-gray-300 px-6 py-4 flex justify-between items-center sticky top-0 z-50 print:hidden shadow-sm">
        <div className="flex items-center gap-4">
          <Link href={`/students/${studentId}?tab=fees`} className="p-2 bg-gray-100 text-gray-600 hover:text-gray-900 rounded-full transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-lg font-black text-gray-900">Fee Statement</h1>
            <p className="text-xs font-bold text-gray-500">{student.fullName}</p>
          </div>
        </div>
      </div>
      <div className="p-6">
        <StatementClientEngine data={statementData} />
      </div>
    </div>
  );
}