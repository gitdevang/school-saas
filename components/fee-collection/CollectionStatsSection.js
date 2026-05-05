"use client";

import { Banknote, Bell, Calculator, IndianRupee, Zap } from "lucide-react";

export default function CollectionStatsSection({
  todayCollection,
  quarterStats,
  recentTransactions,
  isStatsLoading,
  openTally,
}) {
  return (
    <>
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-emerald-600 rounded-[2rem] p-6 sm:p-8 text-white shadow-xl shadow-emerald-600/20 relative overflow-hidden flex flex-col">
          <div className="absolute -right-10 -top-10 text-emerald-500/50 pointer-events-none">
            <IndianRupee size={160} strokeWidth={4} />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row justify-between sm:items-start gap-4 mb-4">
            <div>
              <span className="text-sm font-black uppercase tracking-widest text-emerald-200 block mb-1">
                Total Collection (Today)
              </span>
              {isStatsLoading ? (
                <div className="h-14 w-40 bg-emerald-500/50 animate-pulse rounded-xl mt-2" />
              ) : (
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-4xl font-bold opacity-90">Rs.</span>
                  <span className="text-5xl sm:text-6xl font-black tracking-tight">
                    {todayCollection.total.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={openTally}
              className="w-full sm:w-auto justify-center bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 text-white px-5 py-3 rounded-2xl flex items-center gap-2 text-sm font-extrabold transition-all"
            >
              <Calculator size={18} /> Tally Cash
            </button>
          </div>

          <div className="relative z-10 mt-auto pt-5 border-t border-emerald-500/50 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-6">
              <div className="flex items-center gap-2">
                <Banknote size={20} className="text-emerald-200" />
                <span className="text-base font-bold text-emerald-100">
                  Cash:{" "}
                  {isStatsLoading ? (
                    <span className="inline-block h-4 w-12 bg-emerald-500/50 animate-pulse rounded align-middle ml-1" />
                  ) : (
                    <span className="text-white">Rs.{todayCollection.cash.toLocaleString()}</span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Zap size={20} className="text-emerald-200" />
                <span className="text-base font-bold text-emerald-100">
                  Online:{" "}
                  {isStatsLoading ? (
                    <span className="inline-block h-4 w-12 bg-emerald-500/50 animate-pulse rounded align-middle ml-1" />
                  ) : (
                    <span className="text-white">Rs.{todayCollection.upi.toLocaleString()}</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:ml-auto">
              <span className="text-base font-bold text-emerald-100">
                Receipts:{" "}
                {isStatsLoading ? (
                  <span className="inline-block h-4 w-6 bg-emerald-500/50 animate-pulse rounded align-middle ml-1" />
                ) : (
                  <span className="text-white">{todayCollection.receipts}</span>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white border-2 border-gray-100 rounded-[2rem] p-6 sm:p-8 shadow-sm flex flex-col justify-center">
          <h3 className="text-lg font-black text-gray-900 mb-1">Q1 Dues Radar</h3>
          <p className="text-sm font-bold text-gray-500 mb-6">April - June 2026</p>

          <div className="flex justify-between items-end mb-3">
            {isStatsLoading ? (
              <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-lg" />
            ) : (
              <span className="text-4xl font-black text-gray-900">
                {quarterStats.collected}% <span className="text-base font-bold text-gray-500">Collected</span>
              </span>
            )}
            <span className="text-sm font-black text-rose-500 uppercase tracking-widest">
              {isStatsLoading ? "..." : `${100 - quarterStats.collected}% PENDING`}
            </span>
          </div>

          <div className="w-full h-5 bg-gray-100 rounded-full overflow-hidden shadow-inner flex mb-6">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-1000 ease-out"
              style={{ width: isStatsLoading ? "0%" : `${quarterStats.collected}%` }}
            />
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-rose-50 p-5 rounded-2xl border border-rose-100 gap-4">
            <div>
              <p className="text-sm font-black uppercase text-rose-400 tracking-widest mb-1">Amount Stuck</p>
              {isStatsLoading ? (
                <div className="h-8 w-28 bg-rose-200 animate-pulse rounded-lg mt-1" />
              ) : (
                <p className="text-2xl font-black text-rose-600">Rs.{quarterStats.pendingAmount.toLocaleString()}</p>
              )}
            </div>
            <button className="w-full sm:w-auto bg-rose-500 hover:bg-rose-600 text-white px-6 py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors">
              <Bell size={18} /> Remind All
            </button>
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4 px-2">
          <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Recent Bills / Live Feed</h3>
        </div>

        <div className="bg-white border border-gray-100 rounded-[2rem] shadow-sm overflow-hidden divide-y divide-gray-50">
          {isStatsLoading ? (
            Array(3)
              .fill(0)
              .map((_, index) => (
                <div key={index} className="p-4 sm:p-6 flex items-center justify-between animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:flex w-14 h-14 bg-gray-100 rounded-2xl shrink-0" />
                    <div>
                      <div className="h-5 w-32 bg-gray-200 rounded-md mb-2" />
                      <div className="h-3 w-40 bg-gray-100 rounded-md" />
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="h-6 w-20 bg-gray-200 rounded-md mb-2" />
                    <div className="h-4 w-16 bg-gray-100 rounded-md" />
                  </div>
                </div>
              ))
          ) : recentTransactions.length > 0 ? (
            recentTransactions.map((txn, index) => (
              <div key={index} className="p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex w-14 h-14 bg-gray-50 text-gray-500 border border-gray-200 rounded-2xl items-center justify-center shrink-0 font-black text-xl">
                    {txn.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-base sm:text-lg font-extrabold text-gray-900">{txn.name}</h4>
                    <p className="text-xs sm:text-sm font-bold text-gray-500 mt-0.5">
                      {txn.id} - Class: {txn.class}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-lg sm:text-2xl font-black text-gray-900">+Rs.{txn.amount.toLocaleString()}</span>
                  <div className="flex items-center justify-end gap-2 mt-1.5">
                    <span className="text-[10px] sm:text-xs font-black text-emerald-700 uppercase bg-emerald-100 px-2.5 py-1 rounded-md">
                      {txn.mode}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-gray-400">{txn.time}</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <Banknote size={32} className="text-gray-300" />
              </div>
              <h4 className="text-lg font-black text-gray-800">No collections yet</h4>
              <p className="text-sm font-bold text-gray-400 mt-1 max-w-sm">
                Transactions will appear here in real-time as soon as you generate a receipt.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
