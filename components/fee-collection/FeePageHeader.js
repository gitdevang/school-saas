"use client";

import { Wallet } from "lucide-react";

export default function FeePageHeader() {
  return (
    <div className="bg-white px-6 pt-8 pb-6 border-b border-gray-100 sticky top-0 z-20 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] flex justify-between items-end">
      <div>
        <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
          Fee Counter <Wallet size={32} className="text-emerald-600 fill-emerald-100" />
        </h1>
        <p className="text-sm font-bold text-gray-400 mt-1 uppercase tracking-widest">
          {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
        </p>
      </div>
    </div>
  );
}
