// app/(dashboard)/print/receipt/[feeId]/page.js
import PrintButton from '@/components/PrintButton';
import connectToDatabase from '@/lib/mongodb';
import Fee from '@/models/Fee';
import Student from '@/models/Student';
import Link from 'next/link';

// Helper: Amount in Words (Indian System)
function numberToWords(num) {
  const a = ['','One ','Two ','Three ','Four ', 'Five ','Six ','Seven ','Eight ','Nine ','Ten ','Eleven ','Twelve ','Thirteen ','Fourteen ','Fifteen ','Sixteen ','Seventeen ','Eighteen ','Nineteen '];
  const b = ['', '', 'Twenty','Thirty','Forty','Fifty', 'Sixty','Seventy','Eighty','Ninety'];
  if ((num = num.toString()).length > 9) return 'overflow';
  let n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return; 
  let str = '';
  str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
  str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
  str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
  str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
  str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + 'Only' : 'Only';
  return str;
}

export default async function PrintReceiptPage({ params }) {
  await connectToDatabase();
  
  const { feeId } = await params;
  const feeDoc = await Fee.findById(feeId).populate('student').lean();

  if (!feeDoc) {
    return <div className="p-10 text-center text-red-500 font-bold">Receipt not found!</div>;
  }

  const student = feeDoc.student;
  
  // Financial Calculations based on your Fee Model
  const totalPaid = feeDoc.payments?.reduce((sum, p) => sum + (p.paidAmount || 0), 0) || 0;
  const lateFee = feeDoc.lateFeeApplied || 0;
  const discount = feeDoc.discount || 0;
  
  const grossAmount = feeDoc.totalAmount + lateFee;
  const netPayable = grossAmount - discount;
  const netDue = netPayable - totalPaid;

  // Metadata
  const lastPayment = feeDoc.payments?.length > 0 ? feeDoc.payments[feeDoc.payments.length - 1] : null;
  const receiptDate = lastPayment ? new Date(lastPayment.date).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN');
  const receiptNo = lastPayment ? lastPayment.receiptNumber : `SYS-${feeDoc._id.toString().slice(-5).toUpperCase()}`;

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
        
        {/* TRADITIONAL RECEIPT BORDER BOX */}
        <div className="border-2 border-black p-6 print:border-black print:p-4">
          
          {/* 1. School Header */}
          <div className="text-center border-b-2 border-black pb-4 mb-4">
            <h1 className="text-3xl font-bold uppercase tracking-wide">Saraswati Vidya Mandir</h1>
            <p className="text-sm font-semibold mt-1">Affiliated to CBSE, New Delhi (Affiliation No: 1234567)</p>
            <p className="text-xs mt-1">10A, Vaishali Nagar, Subhash Chowk, Jaipur - 302021</p>
            <p className="text-xs">Contact: +91 98765 43210 | Email: info@school.com</p>
          </div>

          {/* Receipt Title & Meta */}
          <div className="flex justify-between items-end mb-4">
            <div>
              <p className="text-sm"><strong>Receipt No:</strong> <span className="text-red-600 print:text-black">{receiptNo}</span></p>
              <p className="text-sm"><strong>Date:</strong> {receiptDate}</p>
            </div>
            <div className="text-center">
              <span className="bg-black text-white px-4 py-1 font-bold tracking-widest text-sm uppercase print:border print:border-black print:text-black print:bg-white">
                Fee Receipt
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm"><strong>Session:</strong> {feeDoc.academicYear}</p>
              <p className="text-sm"><strong>Status:</strong> {feeDoc.status.toUpperCase()}</p>
            </div>
          </div>

          {/* 2. Student Information Box */}
          <div className="border border-black p-3 mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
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
            <div className="flex">
              <span className="w-32 font-bold">Fee Cycle:</span>
              <span>{feeDoc.feeCycle}</span>
            </div>
          </div>

          {/* 3. Fee Breakdown Table */}
          <div className="mb-4 min-h-[200px]">
            <table className="w-full text-left border border-black text-sm">
              <thead>
                <tr className="border-b border-black">
                  <th className="py-2 px-3 border-r border-black w-16 text-center">S.No.</th>
                  <th className="py-2 px-3 border-r border-black">Particulars</th>
                  <th className="py-2 px-3 w-40 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2 px-3 border-r border-black border-b border-gray-300 text-center">1</td>
                  <td className="py-2 px-3 border-r border-black border-b border-gray-300 font-semibold">
                    Tuition Fee ({feeDoc.feeCycle})
                  </td>
                  <td className="py-2 px-3 border-b border-gray-300 text-right">{feeDoc.totalAmount.toFixed(2)}</td>
                </tr>
                
                {lateFee > 0 && (
                  <tr>
                    <td className="py-2 px-3 border-r border-black border-b border-gray-300 text-center">2</td>
                    <td className="py-2 px-3 border-r border-black border-b border-gray-300">Late Fee Penalty</td>
                    <td className="py-2 px-3 border-b border-gray-300 text-right">{lateFee.toFixed(2)}</td>
                  </tr>
                )}
                
                {discount > 0 && (
                  <tr>
                    <td className="py-2 px-3 border-r border-black border-b border-gray-300 text-center">3</td>
                    <td className="py-2 px-3 border-r border-black border-b border-gray-300">Discount / Concession</td>
                    <td className="py-2 px-3 border-b border-gray-300 text-right">- {discount.toFixed(2)}</td>
                  </tr>
                )}

                {/* Empty rows to maintain table height if needed */}
                <tr className="h-20">
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black"></td>
                  <td></td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t border-black font-bold">
                  <td colSpan="2" className="py-2 px-3 border-r border-black text-right">Net Payable Amount</td>
                  <td className="py-2 px-3 text-right">{netPayable.toFixed(2)}</td>
                </tr>
                <tr className="border-t border-gray-400 font-bold">
                  <td colSpan="2" className="py-2 px-3 border-r border-black text-right">Amount Received</td>
                  <td className="py-2 px-3 text-right">{totalPaid.toFixed(2)}</td>
                </tr>
                <tr className="border-t border-black font-bold bg-gray-100 print:bg-white">
                  <td colSpan="2" className="py-2 px-3 border-r border-black text-right">Balance Due</td>
                  <td className="py-2 px-3 text-right">{netDue.toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* 4. Amount in Words & Payment Mode */}
          <div className="mb-12 text-sm flex justify-between">
            <div>
              <p className="mb-1"><strong>Amount in Words:</strong> Rupees {numberToWords(totalPaid)}</p>
              <p>
                <strong>Payment Mode:</strong> {lastPayment ? lastPayment.paymentMode : 'N/A'}
                {feeDoc.payments?.length > 1 && ` (Includes ${feeDoc.payments.length} partial payments)`}
              </p>
            </div>
            {netDue > 0 && (
               <div className="border border-black px-4 py-2 font-bold flex items-center justify-center">
                 DUE: ₹{netDue}
               </div>
            )}
          </div>

          {/* 5. Footer Signatures */}
          <div className="flex justify-between items-end mt-12 px-8">
            <div className="text-center">
              <div className="w-40 border-t border-black"></div>
              <p className="text-sm font-bold mt-1">Cashier's Signature</p>
            </div>
            <div className="text-center">
              <div className="w-40 border-t border-black"></div>
              <p className="text-sm font-bold mt-1">Authorized Signatory</p>
            </div>
          </div>
          
          <div className="text-center mt-6 text-[10px] text-gray-500 print:text-black">
            * This is a computer-generated receipt. Subject to realization of cheque.
          </div>

        </div>
      </div>
    </div>
  );
}