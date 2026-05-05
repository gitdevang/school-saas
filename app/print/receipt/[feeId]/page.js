import connectToDatabase from '@/lib/mongodb';
import Fee from '@/models/Fee';
import Student from '@/models/Student'; // Needed for population
import Link from 'next/link';
import { ArrowLeft, Printer, FileText, ScrollText } from 'lucide-react';
import PrintClientEngine from './PrintClientEngine'; // Client component hum niche banayenge

export default async function ReceiptPrintPage({ params }) {
  await connectToDatabase();

  const {feeId} = await params;
  
  const feeDocument = await Fee.findById(feeId).populate('student').lean();

  if (!feeDocument) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <h1 className="text-2xl font-black text-gray-800">Receipt Not Found</h1>
        <p className="text-gray-500 mt-2">The requested fee record does not exist.</p>
        <Link href="/fees" className="mt-5 bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2">
          <ArrowLeft size={18} /> Back to Desk
        </Link>
      </div>
    );
  }

  // 2. Extract the Latest Receipt from the payments array
  const payments = feeDocument.payments || [];
  const latestPayment = payments.length > 0 
    ? payments.sort((a, b) => new Date(b.date) - new Date(a.date))[0] 
    : null;

  if (!latestPayment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <h1 className="text-xl font-bold text-rose-500">No payment records found in this fee cycle.</h1>
      </div>
    );
  }

  // 3. Calculate Dues for the Receipt
  const totalAmount = feeDocument.totalAmount + (feeDocument.lateFeeApplied || 0) - (feeDocument.discount || 0);
  const totalPaidSoFar = payments.reduce((sum, p) => sum + p.paidAmount, 0);
  const currentDue = Math.max(0, totalAmount - totalPaidSoFar);

  // 4. Prepare clean data object for the Client Component
  const receiptData = {
    schoolName: "RIVERSIDE INTERNATIONAL SCHOOL", // Replace with dynamic if you have school settings
    schoolAddress: "123, Education Hub, Knowledge City, State - 123456",
    schoolPhone: "+91 98765 43210",
    
    receiptNo: latestPayment.receiptNumber,
    date: new Date(latestPayment.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    paymentMode: latestPayment.paymentMode,
    
    studentName: feeDocument.student?.fullName || "Unknown",
    srNo: feeDocument.student?.srNumber || "N/A",
    classSec: `${feeDocument.student?.currentClass || ''} - ${feeDocument.student?.section || ''}`,
    fatherName: feeDocument.student?.fatherName || "N/A",
    
    feeCycle: feeDocument.feeCycle,
    paidAmount: latestPayment.paidAmount,
    currentDue: currentDue,
    totalFee: totalAmount
  };

  return (
    <div className="min-h-screen bg-gray-100 pb-20">
      {/* NO-PRINT HEADER: Ye section print dialog mein nahi aayega */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50 print:hidden shadow-sm">
        <div className="flex items-center gap-4">
          <Link href="/fees" className="p-2 bg-gray-50 text-gray-500 hover:text-gray-900 rounded-full transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-lg font-black text-gray-900">Print Receipt</h1>
            <p className="text-xs font-bold text-gray-500">{receiptData.receiptNo}</p>
          </div>
        </div>
        
        {/* The Client Engine will render the Toggle Buttons and Print Trigger here via Portal or just below */}
      </div>

      {/* RENDER THE CLIENT PRINT ENGINE */}
      <div className="p-6">
        <PrintClientEngine data={receiptData} />
      </div>
    </div>
  );
}