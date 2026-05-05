"use client";

import { Printer } from 'lucide-react';

export default function StatementClientEngine({ data }) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col items-center">
      
      {/* Print Trigger Button (Hides on print) */}
      <div className="w-full print:hidden mb-6 flex justify-end">
        <button 
          onClick={handlePrint}
          className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-2.5 rounded-lg font-bold flex items-center gap-2 transition-transform active:scale-95 shadow-md"
        >
          <Printer size={18} /> Print Statement
        </button>
      </div>

      {/* ======================================= */}
      {/* A4 AUTHENTIC STATEMENT LAYOUT             */}
      {/* ======================================= */}
      <div className="w-full max-w-[210mm] bg-white shadow-2xl print:shadow-none print:w-full p-10 text-black font-serif">
        
        {/* Outer Classic Border */}
        <div className="border-2 border-gray-900 p-8 print:border-black print:p-4 min-h-[250mm]">
          
          {/* A. School Header */}
          <div className="text-center border-b-2 border-gray-900 pb-5 mb-6">
            <h1 className="text-3xl font-black uppercase tracking-wider">{data.schoolName}</h1>
            <p className="text-sm font-bold mt-1 text-gray-700">Affiliated to CBSE, New Delhi</p>
            <p className="text-xs mt-1 text-gray-600">{data.schoolAddress}</p>
            <p className="text-xs text-gray-600">Ph: {data.schoolPhone}</p>
          </div>

          {/* B. Document Title */}
          <div className="text-center mb-6">
            <span className="bg-gray-900 text-white print:border print:border-black print:text-black print:bg-white px-6 py-1.5 font-bold tracking-widest text-sm uppercase">
              Fee Statement / Ledger
            </span>
            <p className="text-xs mt-2 font-bold text-gray-600">Academic Session: {data.academicYear}</p>
          </div>

          {/* C. Student Details Box */}
          <div className="grid grid-cols-2 border border-gray-900 mb-8 text-sm">
            <div className="border-r border-b border-gray-900 p-2.5 flex">
              <span className="w-32 font-bold">Scholar No:</span>
              <span className="font-mono">{data.srNo}</span>
            </div>
            <div className="border-b border-gray-900 p-2.5 flex">
              <span className="w-32 font-bold">Class & Sec:</span>
              <span>{data.classSec}</span>
            </div>
            <div className="border-r border-gray-900 p-2.5 flex">
              <span className="w-32 font-bold">Student Name:</span>
              <span className="font-bold uppercase">{data.studentName}</span>
            </div>
            <div className="p-2.5 flex">
              <span className="w-32 font-bold">Father's Name:</span>
              <span className="uppercase">{data.fatherName}</span>
            </div>
          </div>

          {/* D. Master Financial Summary (The Highlight) */}
          {/* D. Master Financial Summary (The Paradox Fix) */}
          <div className="grid grid-cols-4 bg-gray-50 print:bg-transparent border border-gray-900 mb-8">
            <div className="text-center p-3 border-r border-gray-900">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Annual Fee</p>
              <p className="text-lg font-black mt-1 text-gray-900">₹ {data.totalFee.toLocaleString('en-IN')}</p>
            </div>
            <div className="text-center p-3 border-r border-gray-900">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Total Paid</p>
              <p className="text-lg font-black mt-1 text-emerald-700 print:text-black">₹ {data.totalPaid.toLocaleString('en-IN')}</p>
            </div>
            <div className="text-center p-3 border-r border-gray-900 bg-rose-50 print:bg-transparent">
              <p className="text-[10px] font-bold uppercase tracking-widest text-rose-600 print:text-gray-900">Current Payable</p>
              <p className="text-lg font-black mt-1 text-rose-600 print:text-black">₹ {data.currentPayable.toLocaleString('en-IN')}</p>
            </div>
            <div className="text-center p-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Upcoming (Future)</p>
              <p className="text-lg font-black mt-1 text-gray-600 print:text-black">₹ {data.upcomingDues.toLocaleString('en-IN')}</p>
            </div>
          </div>

          {/* E. Payment History Table */}
          <div className="mb-8">
            <h3 className="text-sm font-bold uppercase tracking-widest mb-2 border-b border-gray-900 inline-block">Payment Timeline</h3>
            
            {data.history.length === 0 ? (
              <div className="border border-gray-400 p-8 text-center text-gray-500 text-sm font-bold mt-2">
                No payments recorded for this academic session.
              </div>
            ) : (
              <table className="w-full text-left border border-gray-900 text-sm mt-2">
                <thead>
                  <tr className="border-b-2 border-gray-900 bg-gray-50 print:bg-transparent">
                    <th className="py-2.5 px-3 border-r border-gray-900 w-12 text-center font-bold">#</th>
                    <th className="py-2.5 px-3 border-r border-gray-900 font-bold">Date</th>
                    <th className="py-2.5 px-3 border-r border-gray-900 font-bold">Receipt No</th>
                    <th className="py-2.5 px-3 border-r border-gray-900 font-bold">Particulars (Cycle)</th>
                    <th className="py-2.5 px-3 border-r border-gray-900 font-bold text-center">Mode</th>
                    <th className="py-2.5 px-3 text-right font-bold w-32">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.history.map((record, index) => (
                    <tr key={index} className="border-b border-gray-300 last:border-b-0 hover:bg-gray-50 print:hover:bg-transparent">
                      <td className="py-2 px-3 border-r border-gray-900 text-center">{index + 1}</td>
                      <td className="py-2 px-3 border-r border-gray-900 whitespace-nowrap">{record.date}</td>
                      <td className="py-2 px-3 border-r border-gray-900 font-mono text-xs">{record.receiptNo}</td>
                      <td className="py-2 px-3 border-r border-gray-900">{record.cycle}</td>
                      <td className="py-2 px-3 border-r border-gray-900 text-center text-xs uppercase">{record.mode}</td>
                      <td className="py-2 px-3 text-right font-bold">{record.amount.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* F. Footer Signatures & Meta */}
          <div className="mt-16 pt-8 border-t border-gray-900 flex justify-between items-end relative">
            <div className="text-[10px] text-gray-500 print:text-black">
              <p>Generated On: {data.generatedOn}</p>
              <p>This is a computer-generated statement.</p>
            </div>
            
            <div className="text-center">
              <div className="w-48 border-t border-gray-900 mb-1"></div>
              <p className="text-sm font-bold uppercase tracking-widest text-gray-700">Accounts Department</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}