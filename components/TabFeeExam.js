import React from 'react'
import Link from 'next/link'
import { CheckCircle, AlertCircle, Calendar, Receipt, Printer, FileText } from 'lucide-react'
import AddReportCardModal from './AddReportCardModal'

const TabFeeExam = ({ student,
    fees,
    marks,
    studentId,
    currentTab,
    quarterlyFee,
    annualFeeExpected,
    totalFeePaid,
    netDue,
    annualPaidPercentage,
    lastPaymentDateStr,
    paymentStatusLabel,
    overallPercentage,
    overallGrade,
    performanceText,
    isPureGradeBased,
    cumulativeMax,
    getGradeFromPercent }) => {
    return (
        <div className="w-full space-y-6">

            {/* Custom Tab Navigation */}
            <div className="bg-white p-1.5 rounded-xl border border-gray-200 inline-flex shadow-sm overflow-x-auto max-w-full">
                <Link href={`/students/${studentId}?tab=fees`} className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${currentTab === 'fees' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}>
                    Fee Ledger
                </Link>
                <Link href={`/students/${studentId}?tab=academics`} className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${currentTab === 'academics' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}>
                    Academics & Exams
                </Link>
            </div>
            {/* TAB 2: DETAILED FEE LEDGER (Top & Middle Row Only) */}
            {currentTab === 'fees' && (
                <div className="space-y-6">

                    {student.isRTE ? (
                        <div className="flex flex-col items-center justify-center text-center p-10 bg-emerald-50 rounded-2xl border border-emerald-100">
                            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 shadow-sm">
                                <CheckCircle size={32} />
                            </div>
                            <h4 className="text-emerald-800 font-extrabold text-xl mb-2">RTE Quota Student</h4>
                            <p className="text-emerald-600 font-medium">Fee collection is disabled. This student is exempted from annual tuition fees.</p>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-8">
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Fee Details</h3>
                            {/* 1. TOP ROW: The "Hero" Summary Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                {/* Card 1: Annual Fee */}
                                <div className="p-5 bg-gray-50 rounded-xl border border-gray-100">
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total Annual Fee</p>
                                    <p className="text-2xl font-black text-gray-900">₹{annualFeeExpected.toLocaleString('en-IN')}</p>
                                    <p className="text-xs font-medium text-gray-500 mt-1">₹{quarterlyFee.toLocaleString('en-IN')} / Quarter</p>
                                </div>

                                {/* Card 2: Total Paid */}
                                <div className="p-5 bg-emerald-50 rounded-xl border border-emerald-100">
                                    <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1">Total Paid (YTD)</p>
                                    <p className="text-2xl font-black text-emerald-700">₹{totalFeePaid.toLocaleString('en-IN')}</p>
                                </div>

                                {/* Card 3: Current Net Due */}
                                <div className={`p-5 rounded-xl border ${netDue > 0 ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
                                    <p className={`text-xs font-bold uppercase tracking-widest mb-1 ${netDue > 0 ? 'text-red-500' : 'text-gray-400'}`}>Current Net Due</p>
                                    <p className={`text-2xl font-black ${netDue > 0 ? 'text-red-600' : 'text-gray-900'}`}>₹{netDue.toLocaleString('en-IN')}</p>
                                    {netDue > 0 && <p className="text-xs font-medium text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={12} /> Requires Attention</p>}
                                </div>

                                {/* Card 4: Last Payment */}
                                <div className="p-5 bg-blue-50 rounded-xl border border-blue-100">
                                    <p className="text-xs font-bold text-blue-500 uppercase tracking-widest mb-1">Last Payment</p>
                                    <p className="text-2xl font-black text-blue-700">{lastPaymentDateStr}</p>
                                    {/* Naya Conflict Solver Badge */}
                                    {paymentStatusLabel && (
                                        <div className={`mt-2 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider inline-flex w-fit ${paymentStatusLabel.color}`}>
                                            {paymentStatusLabel.text}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 2. MIDDLE ROW: Visual Progress Bar */}
                            <div className="mb-2">
                                <div className="flex justify-between items-end mb-2">
                                    <div>
                                        <h4 className="text-sm font-bold text-gray-900">Annual Fee Collection Progress</h4>
                                        <p className="text-xs text-gray-500 font-medium">Based on total expected session fee.</p>
                                    </div>
                                    <span className="text-lg font-black text-emerald-600">{annualPaidPercentage}%</span>
                                </div>

                                {/* The Thick Bar */}
                                <div className="w-full bg-gray-100 rounded-full h-4 border border-gray-200 overflow-hidden shadow-inner">
                                    <div
                                        className="bg-emerald-500 h-4 rounded-full transition-all duration-1000 ease-in-out relative"
                                        style={{ width: `${annualPaidPercentage}%` }}
                                    >
                                        {/* Subtle stripe effect on the bar for a premium look */}
                                        <div className="absolute inset-0 bg-white/20" style={{ backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,.15) 25%, transparent 25%, transparent 50%, rgba(255,255,255,.15) 50%, rgba(255,255,255,.15) 75%, transparent 75%, transparent)', backgroundSize: '1rem 1rem' }}></div>
                                    </div>
                                </div>
                            </div>

                            {/* Placeholder for Bottom Row: The Data Table */}
                            {/* 3. BOTTOM ROW: The Detailed Ledger Table */}
                            <div className="mt-10">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="text-sm font-bold text-gray-900">Quarterly Breakdown</h4>
                                    <Link
                                        href={`/print/statement/${studentId}`}
                                        target="_blank"
                                        className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md transition-colors"
                                    >
                                        View & Print Statement
                                    </Link>
                                </div>

                                <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500 font-bold">
                                                    <th className="p-4 w-1/6">Cycle</th>
                                                    <th className="p-4 w-1/6">Status</th>
                                                    <th className="p-4 w-1/4">Payment Date & Mode</th>
                                                    <th className="p-4 w-1/5">Receipt No.</th>
                                                    <th className="p-4 w-1/5">Amount Paid</th>
                                                    <th className="p-4 w-1/5 text-right">Amount Due</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 bg-white">
                                                {fees.length > 0 ? fees.map((fee, idx) => {
                                                    const totalPaidForQuarter = fee.payments?.reduce((acc, curr) => acc + (curr.paidAmount || 0), 0) || 0;

                                                    return (
                                                        <tr key={idx} className="hover:bg-blue-50/30 transition-colors group">
                                                            {/* Cycle Name */}
                                                            <td className="p-4">
                                                                <span className="font-bold text-gray-900">{fee.feeCycle}</span>
                                                            </td>

                                                            {/* Status Badge */}
                                                            <td className="p-4">
                                                                <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border ${fee.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                                                    fee.status === 'Partial' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                                                        'bg-red-50 text-red-600 border-red-100'
                                                                    }`}>
                                                                    {fee.status}
                                                                </span>
                                                            </td>

                                                            {/* Payment Date & Mode (Handles multiple partial payments) */}
                                                            <td className="p-4">
                                                                {fee.payments?.length > 0 ? (
                                                                    <div className="space-y-1.5">
                                                                        {fee.payments.map((p, i) => (
                                                                            <div key={i} className="text-sm font-medium text-gray-600 flex items-center gap-2">
                                                                                <Calendar size={14} className="text-gray-400" />
                                                                                {p.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                                                <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded font-semibold ml-1">
                                                                                    {p.paymentMode || 'Cash'}
                                                                                </span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-sm text-gray-400 font-medium italic">No payments yet</span>
                                                                )}
                                                            </td>

                                                            {/* Receipt Numbers (Clickable) */}
                                                            <td className="p-4">
                                                                {fee.payments?.length > 0 ? (
                                                                    <div className="space-y-1.5 flex flex-col items-start">
                                                                        {fee.payments.map((p, i) => (
                                                                            <Link
                                                                                key={i}
                                                                                href={`/print/receipt/${fee._id}`} // Magic Link!
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                className="text-xs font-black text-blue-700 tracking-wider bg-blue-50 px-2 py-1 rounded border border-blue-100 flex items-center gap-1.5 cursor-pointer hover:bg-blue-600 hover:text-white hover:border-blue-700 transition-all shadow-sm"
                                                                                title="Print official receipt"
                                                                            >
                                                                                <Receipt size={12} className="opacity-70" />
                                                                                {p.receiptNumber}
                                                                            </Link>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-sm text-gray-400">--</span>
                                                                )}
                                                            </td>

                                                            {/* Amount Breakdown */}
                                                            <td className="p-4">
                                                                <div className="text-lg font-black text-emerald-700">
                                                                    ₹{totalPaidForQuarter.toLocaleString('en-IN')}
                                                                </div>
                                                                <div className="text-xs text-gray-500 font-medium mt-0.5">
                                                                    Total: ₹{fee.totalAmount.toLocaleString('en-IN')}
                                                                </div>
                                                            </td>

                                                            {/* Naya Amount Due Column */}
                                                            <td className="p-4 text-right">
                                                                <div className={`text-lg font-black ${fee.totalAmount - totalPaidForQuarter > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                                                                    ₹{(fee.totalAmount - totalPaidForQuarter).toLocaleString('en-IN')}
                                                                </div>
                                                                {fee.totalAmount - totalPaidForQuarter > 0 && (
                                                                    <div className="text-[10px] text-red-500 font-bold uppercase tracking-wider mt-0.5">
                                                                        Pending
                                                                    </div>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                }) : (
                                                    <tr>
                                                        <td colSpan="5" className="p-8 text-center text-gray-500 font-medium">
                                                            No fee cycles have been generated for this student yet.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
            {/* TAB 3: ACADEMICS & EXAMS */}
            {currentTab === 'academics' && (
                <div className="space-y-6">

                    {/* 1. TOP HERO STATS (Inspired by your UI) */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-gray-100 text-center">
                            <div className="py-2">
                                <p className="text-sm font-bold text-gray-800 mb-1">Overall Percentage</p>
                                <p className="text-4xl font-black text-blue-600">{!isPureGradeBased && cumulativeMax > 0 ? `${overallPercentage}%` : '-'}</p>
                            </div>
                            <div className="py-2">
                                <p className="text-sm font-bold text-gray-800 mb-1">Overall Grade</p>
                                <p className="text-4xl font-black text-purple-600">{overallGrade}</p>
                            </div>
                            <div className="py-2">
                                <p className="text-sm font-bold text-gray-800 mb-1">Overall Performance</p>
                                <p className="text-4xl font-black text-emerald-500">{performanceText}</p>
                            </div>
                        </div>
                    </div>

                    {/* 2. EXAM TABLES */}
                    {marks.length > 0 ? marks.map((exam, idx) => {

                        // Calculate totals for this specific exam
                        let examTotalMax = 0;
                        let examTotalObtained = 0;
                        let hasMarks = false;

                        exam.subjects.forEach(sub => {
                            if (sub.maxMarks !== null && sub.theoryMarks !== null) {
                                examTotalMax += sub.maxMarks;
                                examTotalObtained += sub.theoryMarks;
                                hasMarks = true;
                            }
                        });

                        const examPercent = examTotalMax > 0 ? Math.round((examTotalObtained / examTotalMax) * 100) : 0;
                        const examGrade = hasMarks ? getGradeFromPercent(examPercent) : '-';

                        return (
                            <div key={idx} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

                                {/* Exam Header */}
                                <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
                                    <h3 className="font-extrabold text-gray-900 text-lg">{exam.examTitle} - Results</h3>

                                    <div className="flex items-center gap-3">
                                        <span className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wide ${exam.finalStatus === 'Pass' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                                            Status: {exam.finalStatus || 'Declared'}
                                        </span>

                                        {/* PRINT BUTTON */}
                                        <Link
                                            href={`/print/report-card/${exam._id}`}
                                            target="_blank"
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-md text-xs font-bold hover:bg-gray-50 hover:text-blue-600 transition-colors shadow-sm"
                                        >
                                            <Printer size={14} /> Print
                                        </Link>
                                    </div>
                                </div>

                                {/* Subjects Table */}
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="bg-white border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500 font-bold">
                                                <th className="p-4 w-16 text-center">S.No</th>
                                                <th className="p-4">Subject</th>
                                                <th className="p-4 text-center">Max Marks</th>
                                                <th className="p-4 text-center">Marks Obtained</th>
                                                <th className="p-4 text-center">Percent</th>
                                                <th className="p-4 text-center">Grade</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {exam.subjects.map((sub, i) => {
                                                const subPercent = (sub.theoryMarks !== null && sub.maxMarks > 0)
                                                    ? Math.round((sub.theoryMarks / sub.maxMarks) * 100)
                                                    : null;

                                                // Smart Grade logic: DB ka grade lo, nahi toh percentage se nikalo
                                                const displayGrade = sub.grade || (subPercent !== null ? getGradeFromPercent(subPercent) : '-');

                                                return (
                                                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                                        <td className="p-4 text-center text-sm font-medium text-gray-400">{i + 1}</td>
                                                        <td className="p-4 font-bold text-gray-800">{sub.subjectName}</td>
                                                        <td className="p-4 text-center font-medium text-gray-500">{sub.maxMarks !== null ? sub.maxMarks : '-'}</td>
                                                        <td className="p-4 text-center font-bold text-gray-900">{sub.theoryMarks !== null ? sub.theoryMarks : '-'}</td>
                                                        <td className="p-4 text-center font-medium text-gray-600">{subPercent !== null ? `${subPercent}%` : '-'}</td>
                                                        <td className="p-4 text-center">
                                                            <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${displayGrade.includes('A') ? 'bg-emerald-50 text-emerald-700' : displayGrade.includes('B') ? 'bg-blue-50 text-blue-700' : displayGrade.includes('C') ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-700'}`}>
                                                                {displayGrade}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}

                                            {/* TOTAL ROW (Only show if this exam uses marks) */}
                                            {hasMarks && (
                                                <tr className="bg-orange-50/30 border-t-2 border-gray-100">
                                                    <td className="p-4 text-center text-sm font-bold text-gray-900">Total</td>
                                                    <td className="p-4 font-bold text-gray-400">---</td>
                                                    <td className="p-4 text-center font-black text-gray-900">{examTotalMax}</td>
                                                    <td className="p-4 text-center font-black text-gray-900">{examTotalObtained}</td>
                                                    <td className="p-4 text-center font-black text-gray-900">{examPercent}%</td>
                                                    <td className="p-4 text-center font-black text-gray-900">{examGrade}</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )
                    }) : (
                        <div className="bg-white rounded-2xl p-10 border border-gray-200 text-center flex flex-col items-center justify-center">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                <FileText size={24} className="text-gray-400" />
                            </div>
                            <p className="text-gray-600 font-bold text-lg mb-1">No Academic Records</p>
                            <p className="text-gray-500 text-sm font-medium">Exam results haven't been uploaded for this session yet.</p>
                        </div>
                    )}

                    {/* Add New Report Card Button */}
                    <div className="flex justify-center mt-6">
                        <AddReportCardModal studentId={student._id.toString()} studentClass={student.currentClass} />
                    </div>

                </div>
            )}
        </div>
    )
}

export default TabFeeExam