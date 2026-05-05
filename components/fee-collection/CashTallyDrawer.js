"use client";

import { Calculator, X } from "lucide-react";

const NOTE_VALUES = [500, 200, 100, 50, 20, 10];

export default function CashTallyDrawer({
  isOpen,
  notes,
  setNotes,
  todayCollection,
  calculatedCash,
  cashDifference,
  onClose,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-120 bg-white shadow-2xl z-50 transform transition-transform duration-300 flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
            <Calculator className="text-emerald-600" /> Cash Register Tally
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-rose-500 rounded-full hover:bg-rose-50 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <p className="text-xs font-bold text-gray-500 mb-6">Enter the count of physical notes in your cash drawer.</p>

          {NOTE_VALUES.map((note) => (
            <div key={note} className="flex items-center gap-4">
              <span className="w-16 text-right text-sm font-black text-gray-700">Rs.{note}</span>
              <span className="text-gray-300 font-bold">x</span>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={notes[`n${note}`]}
                onChange={(e) => setNotes({ ...notes, [`n${note}`]: e.target.value })}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 font-bold text-gray-900 outline-none focus:border-emerald-400 focus:bg-white"
              />
              <span className="w-20 text-right text-sm font-black text-emerald-600">
                Rs.{((Number(notes[`n${note}`]) || 0) * note).toLocaleString()}
              </span>
            </div>
          ))}

          <div className="flex items-center gap-4 pt-2">
            <span className="w-16 text-right text-sm font-black text-gray-700">Coins</span>
            <span className="text-gray-300 font-bold">+</span>
            <input
              type="number"
              min="0"
              placeholder="Total coin amount"
              value={notes.coins}
              onChange={(e) => setNotes({ ...notes, coins: e.target.value })}
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 font-bold text-gray-900 outline-none focus:border-emerald-400 focus:bg-white"
            />
          </div>
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-bold text-gray-500">System Cash:</span>
            <span className="text-base font-black text-gray-900">Rs.{todayCollection.cash.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-5">
            <span className="text-sm font-bold text-gray-500">Counted Cash:</span>
            <span className="text-2xl font-black text-emerald-600">Rs.{calculatedCash.toLocaleString()}</span>
          </div>

          <div
            className={`p-4 rounded-xl flex items-center justify-center font-black text-sm ${
              cashDifference === 0
                ? "bg-emerald-100 text-emerald-700"
                : cashDifference > 0
                  ? "bg-blue-100 text-blue-700"
                  : "bg-rose-100 text-rose-700"
            }`}
          >
            {cashDifference === 0
              ? "Cash perfectly matches system!"
              : cashDifference > 0
                ? `You have Rs.${Math.abs(cashDifference).toLocaleString()} EXTRA cash`
                : `You are SHORT by Rs.${Math.abs(cashDifference).toLocaleString()}`}
          </div>
        </div>
      </div>
    </>
  );
}
