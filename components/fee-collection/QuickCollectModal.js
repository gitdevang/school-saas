"use client";

import { CheckCircle2, Loader2, Printer, X, Zap } from "lucide-react";
import PaymentModeButtons from "./PaymentModeButtons";

export default function QuickCollectModal({
  isOpen,
  onClose,
  successData,
  quickPayForm,
  setQuickPayForm,
  foundStudent,
  isFetchingStudent,
  handleFindStudent,
  handleGenerateReceipt,
  isSubmitting,
}) {
  if (!isOpen) return null;

  const hasPendingFees = foundStudent?.pendingFees?.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden relative z-10 animate-in zoom-in-95 duration-200 flex flex-col">
        <div className="px-6 py-5 border-b border-gray-100 bg-emerald-50/50 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 text-emerald-600 p-2 rounded-xl">
              <Zap size={20} />
            </div>
            <h2 className="text-xl font-black text-gray-900">Quick Receipt</h2>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-rose-500 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {successData ? (
          <div className="p-10 flex flex-col items-center justify-center text-center animate-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-5 shadow-inner">
              <CheckCircle2 size={40} className="text-emerald-600 animate-bounce" />
            </div>
            <h3 className="text-2xl font-black text-gray-900 mb-2">Payment Secured!</h3>
            <p className="text-sm font-bold text-gray-500 mb-6">
              {quickPayForm.receiptNumber} - Rs.{quickPayForm.amount}
            </p>
            <div className="flex items-center gap-3 text-emerald-600 bg-emerald-50 px-5 py-3 rounded-2xl font-extrabold text-sm">
              <Loader2 size={18} className="animate-spin" /> Redirecting to Print Layout...
            </div>
          </div>
        ) : (
          <>
            <div className="p-6 space-y-5">
              <div>
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">
                  Student SR / Roll No.
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickPayForm.srNo}
                    onChange={(e) => setQuickPayForm({ ...quickPayForm, srNo: e.target.value })}
                    placeholder="e.g. 1045"
                    disabled={foundStudent !== null}
                    className={`flex-1 border-2 text-lg font-bold rounded-2xl px-4 py-3 outline-none transition-all ${
                      foundStudent
                        ? "bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed"
                        : "bg-white border-gray-200 text-gray-900 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                    }`}
                    autoFocus
                  />
                  <button
                    onClick={handleFindStudent}
                    disabled={isFetchingStudent || (!foundStudent && !quickPayForm.srNo)}
                    className={`px-5 rounded-2xl font-black text-sm flex items-center justify-center transition-all w-32 shrink-0 ${
                      foundStudent
                        ? "bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100"
                        : "bg-gray-900 text-white hover:bg-gray-800 shadow-md disabled:opacity-50"
                    }`}
                  >
                    {isFetchingStudent ? <Loader2 size={18} className="animate-spin" /> : foundStudent ? "Edit SR" : "Find"}
                  </button>
                </div>
              </div>

              {foundStudent && !hasPendingFees && (
                <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-6 text-center animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 size={32} className="text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-black text-emerald-700">All Dues Cleared!</h3>
                  <p className="text-sm font-bold text-emerald-600/80 mt-1">This student has no pending fees.</p>
                </div>
              )}

              {hasPendingFees && (
                <div className="space-y-5 animate-in slide-in-from-bottom-2 duration-300">
                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 flex justify-between">
                      <span>Receipt Number</span>
                      <span className="text-emerald-600">Editable</span>
                    </label>
                    <input
                      type="text"
                      value={quickPayForm.receiptNumber}
                      onChange={(e) => setQuickPayForm({ ...quickPayForm, receiptNumber: e.target.value })}
                      placeholder="e.g. RCPT-12345"
                      className="w-full bg-white border-2 border-gray-200 text-gray-900 text-base font-bold rounded-2xl px-4 py-3 outline-none focus:border-emerald-400 transition-all uppercase"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">
                      Fee Cycle (Quarter)
                    </label>
                    <select
                      value={quickPayForm.feeCycle}
                      onChange={(e) => {
                        const selectedFee = foundStudent.pendingFees.find((fee) => fee.feeCycle === e.target.value);
                        setQuickPayForm({
                          ...quickPayForm,
                          feeCycle: e.target.value,
                          amount: selectedFee ? selectedFee.dueAmount.toString() : "0",
                        });
                      }}
                      className="w-full bg-white border-2 border-gray-200 text-gray-900 text-base font-bold rounded-2xl px-4 py-3 outline-none focus:border-emerald-400 cursor-pointer appearance-none"
                    >
                      <option value="" disabled>
                        Select Cycle
                      </option>
                      {foundStudent.pendingFees.map((fee, idx) => (
                        <option key={idx} value={fee.feeCycle}>
                          {fee.feeCycle} (Due: Rs.{fee.dueAmount})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 flex justify-between">
                      <span>Paying Amount (Rs.)</span>
                      <span className="text-emerald-600">Editable</span>
                    </label>
                    <input
                      type="number"
                      value={quickPayForm.amount}
                      onChange={(e) => setQuickPayForm({ ...quickPayForm, amount: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-2xl font-black rounded-2xl px-4 py-3 outline-none focus:border-emerald-500 focus:bg-white transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Payment Mode</label>
                    <PaymentModeButtons
                      mode={quickPayForm.mode}
                      onChange={(mode) => setQuickPayForm({ ...quickPayForm, mode })}
                    />
                  </div>
                </div>
              )}
            </div>

            {(!foundStudent || hasPendingFees) && (
              <div className="p-6 border-t border-gray-100 bg-gray-50">
                <button
                  onClick={handleGenerateReceipt}
                  disabled={!foundStudent || !quickPayForm.amount || !quickPayForm.receiptNumber || isSubmitting}
                  className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg relative overflow-hidden"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={20} className="animate-spin" /> Processing...
                    </>
                  ) : (
                    <>
                      <Printer size={20} /> Generate Receipt
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
