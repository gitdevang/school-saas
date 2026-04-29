// app/print/statement/[studentId]/page.js
import connectToDatabase from '@/lib/mongodb';
import Fee from '@/models/Fee';
import Student from '@/models/Student';
import Link from 'next/link';
import PrintButton from '@/components/PrintButton';

export default async function PrintStatementPage({ params }) {
  await connectToDatabase();
  const { studentId } = await params;
  
  const student = await Student.findById(studentId).lean();
  if (!student) return <div className="p-10 text-center text-red-500 font-bold">Student not found!</div>;

  // Fetch all fees for this student
  const fees = await Fee.find({ student: studentId }).sort({ createdAt: 1 }).lean();

  // Grand Math Calculations
  let grandTotalExpected = 0;
  let grandTotalPaid = 0;

  fees.forEach(fee => {
    // Expected amount (Total + Late Fee - Discount)
    const expected = (fee.totalAmount || 0) + (fee.lateFeeApplied || 0) - (fee.discount || 0);
    grandTotalExpected += expected;
    
    // Paid amount
    const paidForCycle = fee.payments?.reduce((sum, p) => sum + (p.paidAmount || 0), 0) || 0;
    grandTotalPaid += paidForCycle;
  });

  const grandNetDue = grandTotalExpected - grandTotalPaid;
  const statementDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="min-h-screen bg-gray-200 py-8 print:py-0 print:bg-white flex flex-col items-center font-serif">
      
      {/* Top Action Bar (Hides during printing) */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-6 print:hidden px-4 font-sans">
        <Link href={`/students/${student._id}?tab=fees`} className="text-blue-600 font-bold hover:underline text-sm">
          &larr; Back to Profile
        </Link>
        <PrintButton />
      </div>

      {/* A4 Size Paper Container */}
      <div className="w-full max-w-4xl bg-white shadow-xl print:shadow-none print:w-full print:max-w-full p-8 md:p-12 text-black">
        
        {/* TRADITIONAL BORDER BOX */}
        <div className="border-2 border-black p-6 print:border-black print:p-4">
          
          {/* 1. School Header (Matches Receipt) */}
          <div className="text-center border-b-2 border-black pb-4 mb-4">
            <h1 className="text-3xl font-bold uppercase tracking-wide">Saraswati Vidya Mandir</h1>
            <p className="text-sm font-semibold mt-1">Affiliated to CBSE, New Delhi (Affiliation No: 1234567)</p>
            <p className="text-xs mt-1">10A, Vaishali Nagar, Subhash Chowk, Jaipur - 302021</p>
            <p className="text-xs">Contact: +91 98765 43210 | Email: info@school.com</p>
          </div>

          {/* Statement Title & Meta */}
          <div className="flex justify-between items-end mb-4">
            <div>
              <p className="text-sm"><strong>Date:</strong> {statementDate}</p>
            </div>
            <div className="text-center">
              <span className="bg-black text-white px-4 py-1 font-bold tracking-widest text-sm uppercase print:border print:border-black print:text-black print:bg-white">
                Fee Statement / Ledger
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm"><strong>Session:</strong> 2026-27</p>
            </div>
          </div>

          {/* 2. Student Information Box (Matches Receipt Style) */}
          <div className="border border-black p-3 mb-6 grid grid-cols-2 gap-x-4 gap-y-2 text-sm bg-gray-50 print:bg-transparent">
            <div className="flex">
              <span className="w-32 font-bold">Scholar No:</span>
              <span>{student.srNumber}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold">Class & Sec:</span>
              <span>{student.currentClass} - '{student.section}'</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold">Student Name:</span>
              <span className="font-semibold uppercase">{student.fullName}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold">Roll No:</span>
              <span>{student.rollNo || 'N/A'}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold">Father's Name:</span>
              <span className="uppercase">{student.fatherName}</span>
            </div>
          </div>

          {/* 3. The Master Ledger Table */}
          <div className="mb-8 border border-black min-h-[300px]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-black bg-gray-100 print:bg-white">
                  <th className="py-2 px-3 border-r border-black font-bold">Fee Cycle</th>
                  <th className="py-2 px-3 border-r border-black font-bold text-center">Status</th>
                  <th className="py-2 px-3 border-r border-black font-bold text-right">Expected (₹)</th>
                  <th className="py-2 px-3 border-r border-black font-bold text-right">Paid (₹)</th>
                  <th className="py-2 px-3 font-bold text-right">Balance (₹)</th>
                </tr>
              </thead>
              <tbody>
                {fees.length > 0 ? fees.map((fee, idx) => {
                  const expected = (fee.totalAmount || 0) + (fee.lateFeeApplied || 0) - (fee.discount || 0);
                  const paid = fee.payments?.reduce((sum, p) => sum + (p.paidAmount || 0), 0) || 0;
                  const balance = expected - paid;

                  return (
                    <tr key={idx} className="border-b border-gray-300">
                      <td className="py-2 px-3 border-r border-black">
                        <span className="font-semibold">{fee.feeCycle}</span>
                        {fee.payments?.length > 0 && (
                          <span className="block text-[10px] text-gray-600 mt-0.5 print:text-black">
                            Last Pay: {new Date(fee.payments[fee.payments.length - 1].date).toLocaleDateString('en-IN')}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 border-r border-black text-center font-bold text-xs uppercase">
                        {fee.status}
                      </td>
                      <td className="py-2 px-3 border-r border-black text-right">{expected.toFixed(2)}</td>
                      <td className="py-2 px-3 border-r border-black text-right">{paid.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-semibold">{balance.toFixed(2)}</td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500 font-medium italic">No fee records found for this student.</td>
                  </tr>
                )}
              </tbody>
              {/* Grand Totals Footer */}
              <tfoot>
                <tr className="border-t-2 border-black font-bold bg-gray-100 print:bg-white">
                  <td colSpan="2" className="py-3 px-3 border-r border-black text-right uppercase">Grand Totals</td>
                  <td className="py-3 px-3 border-r border-black text-right">{grandTotalExpected.toFixed(2)}</td>
                  <td className="py-3 px-3 border-r border-black text-right">{grandTotalPaid.toFixed(2)}</td>
                  <td className="py-3 px-3 text-right">{grandNetDue.toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* 4. Notice / Signatures Section */}
          <div className="flex justify-between items-end mt-16 px-4">
            <div className="w-2/3">
              <p className="text-[11px] text-gray-600 italic print:text-black font-sans">
                * This is a computer-generated statement of account. <br/>
                * Please clear the pending dues of <strong>₹{grandNetDue.toFixed(2)}</strong> (if any) before the next examination cycle.
              </p>
            </div>
            <div className="text-center w-1/3">
              <div className="w-full border-t border-black"></div>
              <p className="text-sm font-bold mt-1">Authorized Signatory</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}