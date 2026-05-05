"use client";

import { useState } from 'react';
import { Printer, ScrollText, FileText, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

// Helper: Convert Number to Indian Rupees Words
const numberToWords = (num) => {
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  if ((num = num.toString()).length > 9) return 'Overflow';
  let n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return; 
  let str = '';
  str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
  str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
  str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
  str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
  str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + 'Only' : 'Only';
  return str;
};

export default function PrintClientEngine({ data }) {
  const [layout, setLayout] = useState('a4'); // Default to authentic A4

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col items-center">
      
      {/* ======================================= */}
      {/* TOP CONTROLS (Hides on Print)           */}
      {/* ======================================= */}
      <div className="w-full print:hidden mb-6 flex flex-col sm:flex-row items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-200 gap-4 font-sans">
        <Link href="/fees" className="text-gray-600 font-bold hover:text-gray-900 text-sm flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Desk
        </Link>
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button 
            onClick={() => setLayout('a4')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all ${layout === 'a4' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <FileText size={16} /> Standard A4 (CBSE Style)
          </button>
          <button 
            onClick={() => setLayout('thermal')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all ${layout === 'thermal' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <ScrollText size={16} /> Thermal (80mm)
          </button>
        </div>

        <button 
          onClick={handlePrint}
          className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-transform active:scale-95 shadow-md"
        >
          <Printer size={16} /> Print Receipt
        </button>
      </div>

      {/* ======================================= */}
      {/* 1. TRADITIONAL A4 CBSE RECEIPT LAYOUT   */}
      {/* ======================================= */}
      {layout === 'a4' && (
        <div className="w-full max-w-[210mm] bg-white shadow-2xl print:shadow-none print:w-full p-8 text-black font-serif">
          
          {/* Outer Double Border for Classic Look */}
          <div className="border-4 border-double border-gray-900 p-1 print:border-black">
            <div className="border border-gray-900 p-6 print:border-black relative">
              
              {/* Optional Background Watermark (Uncomment if you have a logo) */}
              {/* <div className="absolute inset-0 opacity-5 flex items-center justify-center pointer-events-none">
                <img src="/logo.png" className="w-64 h-64 grayscale" />
              </div> */}

              {/* A. School Header */}
              <div className="text-center border-b-2 border-gray-900 pb-4 mb-4 relative z-10">
                <h1 className="text-3xl font-black uppercase tracking-wider text-gray-900">{data.schoolName || 'Saraswati Vidya Mandir'}</h1>
                <p className="text-sm font-bold mt-1 text-gray-700">Affiliated to CBSE, New Delhi (Affiliation No: 1234567)</p>
                <p className="text-xs mt-1 text-gray-600">{data.schoolAddress || '10A, Vaishali Nagar, Subhash Chowk, Jaipur - 302021'}</p>
                <p className="text-xs text-gray-600">Contact: {data.schoolPhone || '+91 98765 43210'} | Email: info@school.com</p>
              </div>

              {/* B. Receipt Title & Meta Info */}
              <div className="flex justify-between items-end mb-4 relative z-10">
                <div>
                  <p className="text-sm"><strong>Receipt No:</strong> <span className="font-mono">{data.receiptNo}</span></p>
                  <p className="text-sm mt-0.5"><strong>Date:</strong> {data.date}</p>
                </div>
                <div className="text-center">
                  <span className="border-2 border-gray-900 px-4 py-1 font-bold tracking-widest text-sm uppercase">
                    Fee Receipt
                  </span>
                  <p className="text-[10px] uppercase font-bold mt-1 tracking-widest">Student Copy</p>
                </div>
                <div className="text-right">
                  <p className="text-sm"><strong>Session:</strong> {data.academicYear || '2026-27'}</p>
                  <p className="text-sm mt-0.5"><strong>Mode:</strong> {data.paymentMode}</p>
                </div>
              </div>

              {/* C. Student Information Grid (Bordered) */}
              <div className="grid grid-cols-2 border-t border-l border-gray-900 mb-6 text-sm relative z-10">
                <div className="border-r border-b border-gray-900 p-2 flex">
                  <span className="w-32 font-bold">Scholar No:</span>
                  <span className="font-mono">{data.srNo}</span>
                </div>
                <div className="border-r border-b border-gray-900 p-2 flex">
                  <span className="w-32 font-bold">Class & Sec:</span>
                  <span>{data.classSec}</span>
                </div>
                <div className="border-r border-b border-gray-900 p-2 flex">
                  <span className="w-32 font-bold">Student Name:</span>
                  <span className="font-bold uppercase">{data.studentName}</span>
                </div>
                <div className="border-r border-b border-gray-900 p-2 flex">
                  <span className="w-32 font-bold">Father's Name:</span>
                  <span className="uppercase">{data.fatherName}</span>
                </div>
              </div>

              {/* D. Main Payment Table (Clear Distinction of CURRENT payment) */}
              <div className="mb-4 relative z-10 min-h-[150px]">
                <table className="w-full text-left border border-gray-900 text-sm">
                  <thead>
                    <tr className="border-b-2 border-gray-900 bg-gray-100 print:bg-transparent">
                      <th className="py-2 px-3 border-r border-gray-900 w-16 text-center font-bold">S.No.</th>
                      <th className="py-2 px-3 border-r border-gray-900 font-bold">Particulars (Current Transaction)</th>
                      <th className="py-2 px-3 w-40 text-right font-bold">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-3 px-3 border-r border-gray-900 text-center">1</td>
                      <td className="py-3 px-3 border-r border-gray-900">
                        <span className="font-bold">Fee Installment Received</span> <br/>
                        <span className="text-xs text-gray-600">For Cycle: {data.feeCycle}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-lg">
                        {data.paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    {/* Empty row to maintain height */}
                    <tr className="h-16">
                      <td className="border-r border-gray-900"></td>
                      <td className="border-r border-gray-900"></td>
                      <td></td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-900 font-bold">
                      <td colSpan="2" className="py-2 px-3 border-r border-gray-900 text-right uppercase tracking-wider">
                        Total Amount Received NOW
                      </td>
                      <td className="py-2 px-3 text-right text-lg">
                        ₹ {data.paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* E. Amount in Words & Cycle Summary Box */}
              <div className="flex flex-col md:flex-row justify-between items-end gap-4 mb-16 relative z-10">
                <div className="flex-1">
                  <p className="text-sm border-b border-dashed border-gray-400 pb-1 inline-block">
                    <strong>Amount in Words:</strong> Rupees {numberToWords(data.paidAmount)}
                  </p>
                </div>
                
                {/* Mini Ledger Box (Context for Parent) */}
                <div className="border border-gray-400 p-3 bg-gray-50 print:bg-transparent text-xs w-64">
                  <p className="font-bold border-b border-gray-300 pb-1 mb-1 text-center uppercase tracking-widest text-[10px]">Cycle Status ({data.feeCycle})</p>
                  <div className="flex justify-between"><span className="text-gray-600">Total Cycle Fee:</span> <span>₹{data.totalFee.toLocaleString()}</span></div>
                  <div className="flex justify-between font-bold text-rose-600 mt-1">
                    <span>Pending Due:</span> <span>₹{data.currentDue.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* F. Signatures */}
              <div className="flex justify-between items-end px-4 relative z-10">
                <div className="text-center">
                  <div className="w-40 border-t border-gray-900 mb-1"></div>
                  <p className="text-sm font-bold">Cashier's Signature</p>
                </div>
                <div className="text-center">
                  <div className="w-40 border-t border-gray-900 mb-1"></div>
                  <p className="text-sm font-bold">Authorized Signatory</p>
                </div>
              </div>

              <div className="text-center mt-8 text-[10px] text-gray-500 print:text-black relative z-10">
                * This is a computer-generated receipt. Subject to realization of cheque/UPI.
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ======================================= */}
      {/* 2. MODERN THERMAL (80mm) LAYOUT         */}
      {/* ======================================= */}
      {layout === 'thermal' && (
        <div className="bg-white p-4 shadow-lg print:shadow-none w-[300px] font-mono text-black mx-auto print:m-0 print:w-[80mm] print:p-2 text-sm">
          
          <div className="text-center mb-3">
            <h2 className="text-base font-bold uppercase leading-tight">{data.schoolName || 'Saraswati Vidya Mandir'}</h2>
            <p className="text-[10px] mt-1">{data.schoolPhone || '+91 98765 43210'}</p>
          </div>
          
          <div className="border-t border-b border-dashed border-black py-1 mb-3 text-center">
            <h3 className="font-bold text-sm uppercase tracking-widest">Fee Receipt</h3>
          </div>

          <div className="text-[11px] space-y-0.5 mb-3">
            <div className="flex justify-between"><span>RCPT:</span> <span className="font-bold">{data.receiptNo}</span></div>
            <div className="flex justify-between"><span>DATE:</span> <span>{data.date}</span></div>
            <div className="flex justify-between"><span>MODE:</span> <span className="font-bold">{data.paymentMode}</span></div>
          </div>

          <div className="border-t border-dashed border-black py-2 text-[11px] space-y-1 mb-3">
            <p><strong>NAME:</strong> {data.studentName}</p>
            <p><strong>SR NO:</strong> {data.srNo} | <strong>CLS:</strong> {data.classSec}</p>
            <p><strong>CYCLE:</strong> {data.feeCycle}</p>
          </div>

          <div className="border-t-2 border-b-2 border-black py-2 mb-3">
            <div className="flex justify-between items-center">
              <span className="font-bold uppercase">Paid Now</span>
              <span className="font-bold text-lg">₹{data.paidAmount.toLocaleString()}</span>
            </div>
          </div>

          <div className="text-[10px] mb-4 space-y-0.5">
            <div className="flex justify-between text-gray-600 print:text-black">
              <span>Total Cycle Fee:</span> <span>₹{data.totalFee.toLocaleString()}</span>
            </div>
            {data.currentDue > 0 && (
              <div className="flex justify-between font-bold">
                <span>Balance Due:</span> <span>₹{data.currentDue.toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="text-center pt-2 text-[9px] uppercase tracking-wider border-t border-dashed border-black">
            <p>Thank You</p>
            <p className="mt-0.5">Computer Generated Receipt</p>
          </div>
        </div>
      )}

    </div>
  );
}