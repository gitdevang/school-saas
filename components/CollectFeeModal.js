// components/CollectFeeModal.js
"use client";

import { useState } from "react";
import { CreditCard, X, Receipt, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";

export default function CollectFeeModal({ pendingFees, studentId }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Form State
  const [feeId, setFeeId] = useState(pendingFees.length > 0 ? pendingFees[0]._id : "");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("Cash");
  const [receiptNo, setReceiptNo] = useState(`REC-${Math.floor(100000 + Math.random() * 900000)}`); // Auto-generate random default
  const [remarks, setRemarks] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // Find the selected fee to pass its details
      const selectedFee = pendingFees.find(f => f._id === feeId);

      const res = await fetch("/api/fees/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId, // Naya add hua
          feeId,
          feeCycle: selectedFee.feeCycle, // Naya add hua
          baseAmount: selectedFee.totalAmount, // Naya add hua
          paidAmount: amount,
          paymentMode: mode,
          receiptNumber: receiptNo,
          remarks
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      // Success! Close modal and refresh page to show updated data
      setIsOpen(false);
      setAmount("");
      setReceiptNo(`REC-${Math.floor(100000 + Math.random() * 900000)}`);
      router.refresh(); 

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Agar saari fees already paid hain
  if (pendingFees.length === 0) {
    return (
      <button disabled className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 font-semibold rounded-lg text-sm border border-emerald-200 cursor-not-allowed">
        <CheckCircle size={16} /> All Clear
      </button>
    );
  }

  return (
    <>
      {/* Trigger Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-sm shadow-sm"
      >
        <CreditCard size={16} /> Collect Fee
      </button>

      {/* Modal Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <Receipt size={20} className="text-blue-600"/> Record Payment
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-red-500 transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 text-red-700 text-sm font-semibold rounded-lg border border-red-100">
                  {error}
                </div>
              )}

              {/* Fee Cycle Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Select Fee Cycle</label>
                <select 
                  value={feeId} 
                  onChange={(e) => setFeeId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
                  required
                >
                  {pendingFees.map(fee => {
                    return (
                      <option key={fee._id} value={fee._id}>
                        {fee.feeCycle} (Due: ₹{fee.due})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Amount & Mode Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Amount (₹)</label>
                  <input 
                    type="number" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold text-gray-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Payment Mode</label>
                  <select 
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank">Bank Transfer</option>
                  </select>
                </div>
              </div>

              {/* Receipt No */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Receipt Number</label>
                <input 
                  type="text" 
                  value={receiptNo}
                  onChange={(e) => setReceiptNo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold text-blue-700 bg-blue-50"
                  required
                />
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Remarks (Optional)</label>
                <input 
                  type="text" 
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Late fee waived off"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                />
              </div>

              {/* Submit Action */}
              <button 
                type="submit" 
                disabled={isLoading}
                className={`w-full mt-4 py-2.5 rounded-lg text-white font-bold transition-all shadow-sm ${isLoading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
              >
                {isLoading ? "Processing..." : "Confirm Payment"}
              </button>
            </form>

          </div>
        </div>
      )}
    </>
  );
}