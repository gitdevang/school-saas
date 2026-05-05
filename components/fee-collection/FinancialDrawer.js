"use client";

import { CheckCircle2, Loader2, Printer, X, Receipt, CalendarDays } from "lucide-react";
import PaymentModeButtons from "./PaymentModeButtons";
import { useEffect } from "react";

export default function FinancialDrawer({
  isOpen,
  onClose,
  drawerStudent,
  drawerTab,
  setDrawerTab,
  successData,
  isFetchingDetails,
  drawerFinancials,
  paymentForm,
  setPaymentForm,
  handleGenerateReceipt,
  isSubmitting,
}) {
  if (!isOpen) return null;

  useEffect(() => {
    console.log(drawerFinancials);
  }, [])
  

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
      />

      <div className="bg-white w-full sm:w-[450px] h-full shadow-[0_0_40px_rgba(0,0,0,0.1)] relative z-10 flex flex-col animate-in slide-in-from-right duration-300">
        
        {/* HEADER */}
        <div className="px-6 py-5 border-b border-gray-100 bg-gray-50 flex justify-between items-start shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-900 text-white rounded-xl flex items-center justify-center font-black text-xl shadow-sm">
              {drawerStudent?.name?.charAt(0) || "S"}
            </div>
            <div>
              <h2 className="text-lg font-black text-gray-900 leading-tight">{drawerStudent?.name || "Student Name"}</h2>
              <p className="text-xs font-bold text-gray-500 mt-1 uppercase tracking-wider">
                {drawerStudent?.srNo || "SR-XXXX"} - Class {drawerStudent?.class || "N/A"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-white rounded-full text-gray-400 hover:text-rose-500 shadow-sm border border-gray-100 transition-colors"
          >
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {/* TABS */}
        <div className="flex px-6 pt-3 gap-6 bg-white border-b border-gray-100 shrink-0">
          <button
            onClick={() => setDrawerTab("collect")}
            className={`pb-3 text-sm font-black transition-all relative ${
              drawerTab === "collect" ? "text-emerald-600" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            Collect Fee
            {drawerTab === "collect" && <div className="absolute bottom-0 left-0 w-full h-1 bg-emerald-500 rounded-t-full" />}
          </button>
          <button
            onClick={() => setDrawerTab("history")}
            className={`pb-3 text-sm font-black transition-all relative ${
              drawerTab === "history" ? "text-blue-600" : "text-gray-400 hover:text-gray-600"
            }`}
          >
            Ledger & History
            {drawerTab === "history" && <div className="absolute bottom-0 left-0 w-full h-1 bg-blue-500 rounded-t-full" />}
          </button>
        </div>

        {/* SCROLLABLE CONTENT */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 p-6">
          
          {/* ======================================= */}
          {/* TAB 1: COLLECT FEE                      */}
          {/* ======================================= */}
          {drawerTab === "collect" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 h-full flex flex-col">
              {successData ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center mt-10">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-5 shadow-inner">
                    <CheckCircle2 size={40} className="text-emerald-600 animate-bounce" />
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 mb-2">Payment Secured!</h3>
                  <p className="text-sm font-bold text-gray-500 mb-6">Redirecting to print layout...</p>
                </div>
              ) : isFetchingDetails ? (
                <div className="space-y-4">
                  <div className="h-14 bg-gray-200 rounded-xl animate-pulse" />
                  <div className="h-20 bg-gray-200 rounded-xl animate-pulse" />
                  <div className="h-14 bg-gray-200 rounded-xl animate-pulse" />
                </div>
              ) : drawerFinancials?.pendingFees?.length === 0 ? (
                <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-6 text-center mt-4">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 size={32} className="text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-black text-emerald-700">All Dues Cleared!</h3>
                  <p className="text-sm font-bold text-emerald-600/80 mt-1">This student has no pending fees.</p>
                </div>
              ) : (
                <div className="flex flex-col h-full">
                  <div className="space-y-4 flex-1">
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1.5 flex justify-between">
                        <span>Receipt Number</span>
                        <span className="text-emerald-600">Editable</span>
                      </label>
                      <input
                        type="text"
                        value={paymentForm.receiptNumber}
                        onChange={(e) => setPaymentForm({ ...paymentForm, receiptNumber: e.target.value })}
                        className="w-full bg-white border-2 border-gray-200 text-gray-900 text-sm font-bold rounded-xl px-4 py-3 outline-none focus:border-emerald-400 transition-all uppercase"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1.5 block">
                        Fee Cycle (Quarter)
                      </label>
                      <select
                        value={paymentForm.feeCycle}
                        onChange={(e) => {
                          const selectedFee = drawerFinancials.pendingFees.find((fee) => fee.feeCycle === e.target.value);
                          setPaymentForm({
                            ...paymentForm,
                            feeCycle: e.target.value,
                            amount: selectedFee ? selectedFee.dueAmount.toString() : "0",
                          });
                        }}
                        className="w-full bg-white border-2 border-gray-200 text-gray-900 text-sm font-bold rounded-xl px-4 py-3 outline-none focus:border-emerald-400 cursor-pointer"
                      >
                        <option value="" disabled>Select Cycle</option>
                        {drawerFinancials?.pendingFees?.map((fee, idx) => (
                          <option key={idx} value={fee.feeCycle}>
                            {fee.feeCycle} (Due: ₹{fee.dueAmount})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1.5 flex justify-between">
                        <span>Paying Amount (₹)</span>
                        <span className="text-emerald-600">Editable</span>
                      </label>
                      <input
                        type="number"
                        value={paymentForm.amount}
                        onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                        className="w-full bg-emerald-50 border-2 border-emerald-200 text-emerald-700 text-2xl font-black rounded-xl px-4 py-3 outline-none focus:border-emerald-500 focus:bg-white transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1.5 block">Payment Mode</label>
                      <PaymentModeButtons
                        mode={paymentForm.mode}
                        onChange={(mode) => setPaymentForm({ ...paymentForm, mode })}
                        includeBank={false}
                        compact
                      />
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-gray-200 pb-2">
                    <button
                      onClick={handleGenerateReceipt}
                      disabled={!paymentForm.amount || !paymentForm.receiptNumber || isSubmitting}
                      className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black text-base flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-lg"
                    >
                      {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Printer size={18} />} 
                      {isSubmitting ? "Processing..." : "Generate Receipt"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================================= */}
          {/* TAB 2: LEDGER & HISTORY                 */}
          {/* ======================================= */}
          {drawerTab === "history" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 h-full">
              {isFetchingDetails ? (
                // SKELETON LOADER FOR HISTORY & LEDGER
                <div className="space-y-4">
                  <div className="h-24 bg-gray-200 rounded-xl animate-pulse" />
                  <div className="h-32 bg-gray-200 rounded-xl animate-pulse" />
                  <div className="space-y-3 mt-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-20 bg-gray-200 rounded-xl animate-pulse" />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-6 pb-6">
                  
                  {/* --- 1. OVERALL SNAPSHOT --- */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-center">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Fee</p>
                      <p className="text-lg font-black text-gray-900">₹{drawerFinancials?.ledgerSummary?.totalFee?.toLocaleString() || 0}</p>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-center">
                      <p className="text-[10px] font-black text-emerald-600/70 uppercase tracking-widest mb-1">Net Paid</p>
                      <p className="text-lg font-black text-emerald-700">₹{drawerFinancials?.ledgerSummary?.totalPaid?.toLocaleString() || 0}</p>
                    </div>
                    <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 text-center">
                      <p className="text-[10px] font-black text-rose-500/70 uppercase tracking-widest mb-1">Net Due</p>
                      <p className="text-lg font-black text-rose-600">₹{drawerFinancials?.ledgerSummary?.totalDue?.toLocaleString() || 0}</p>
                    </div>
                  </div>

                  {/* --- 2. QUARTER-WISE BREAKDOWN --- */}
                  <div>
                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Quarterly Breakdown</h3>
                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm divide-y divide-gray-50">
                      {drawerFinancials?.ledgerSummary?.quarters?.map((q, idx) => (
                        <div key={idx} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="text-sm font-black text-gray-900">{q.cycle}</h4>
                              {q.status === 'Paid' ? (
                                <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase px-2 py-0.5 rounded">Cleared</span>
                              ) : q.status === 'Partial' ? (
                                <span className="bg-orange-100 text-orange-700 text-[9px] font-black uppercase px-2 py-0.5 rounded">Partial</span>
                              ) : (
                                <span className="bg-rose-100 text-rose-700 text-[9px] font-black uppercase px-2 py-0.5 rounded">Unpaid</span>
                              )}
                            </div>
                            <p className="text-xs font-bold text-gray-500">Fee: ₹{q.total.toLocaleString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-bold text-emerald-600 mb-0.5">Paid: ₹{q.paid.toLocaleString()}</p>
                            {q.due > 0 && <p className="text-xs font-black text-rose-500">Due: ₹{q.due.toLocaleString()}</p>}
                          </div>
                        </div>
                      ))}
                      
                      {(!drawerFinancials?.ledgerSummary?.quarters || drawerFinancials.ledgerSummary.quarters.length === 0) && (
                        <div className="p-4 text-center text-sm font-bold text-gray-400">No quarter data available</div>
                      )}
                    </div>
                  </div>

                  {/* --- 3. RECENT RECEIPTS TIMELINE --- */}
                  <div>
                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3 ml-1 flex items-center gap-2">
                      <Receipt size={14} /> Receipt History
                    </h3>
                    
                    {!drawerFinancials?.history || drawerFinancials.history.length === 0 ? (
                      // EMPTY STATE: NO PAST PAYMENTS
                      <div className="bg-white border-2 border-gray-100 border-dashed rounded-2xl p-8 text-center">
                        <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                          <Receipt size={24} className="text-gray-300" />
                        </div>
                        <h3 className="text-sm font-black text-gray-800">No Payments Yet</h3>
                        <p className="text-xs font-bold text-gray-400 mt-1">Receipts will appear here once generated.</p>
                      </div>
                    ) : (
                      // ACTUAL HISTORY LIST
                      <div className="space-y-3">
                        {drawerFinancials.history.map((record, idx) => (
                          <div key={idx} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                            
                            {/* Left Accent Line based on Payment Mode */}
                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${record.paymentMode === 'UPI' ? 'bg-purple-500' : record.paymentMode === 'Bank' ? 'bg-blue-500' : 'bg-emerald-500'}`} />

                            <div className="flex justify-between items-start mb-3 pl-2">
                              <div>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{record.feeCycle}</span>
                                <h4 className="text-sm font-black text-gray-900 leading-tight mt-0.5">{record.receiptNumber}</h4>
                              </div>
                              <div className="text-right">
                                <span className="text-base font-black text-gray-900">₹{record.paidAmount.toLocaleString()}</span>
                                <div className={`text-[9px] font-black uppercase mt-1 px-2 py-0.5 rounded inline-block ${record.paymentMode === 'UPI' ? 'bg-purple-50 text-purple-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                  {record.paymentMode}
                                </div>
                              </div>
                            </div>

                            <div className="pl-2 flex items-center justify-between border-t border-gray-50 pt-3 mt-1">
                              <div className="flex items-center gap-1.5 text-gray-500 text-[11px] font-bold">
                                <CalendarDays size={14} />
                                {new Date(record.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </div>
                              
                              <button
                                onClick={() => window.open(`/print/receipt/${record.feeId}`, '_blank')}
                                className="text-xs font-black text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
                              >
                                <Printer size={14} /> Print
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}