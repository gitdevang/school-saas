"use client";

import { Banknote, BanknoteArrowUp, Zap } from "lucide-react";

const PAYMENT_MODES = [
  { value: "Cash", label: "Cash", Icon: Banknote },
  { value: "UPI", label: "UPI", Icon: Zap },
  { value: "Bank", label: "Bank Transfer", Icon: BanknoteArrowUp },
];

export default function PaymentModeButtons({ mode, onChange, includeBank = true, compact = false }) {
  const modes = includeBank ? PAYMENT_MODES : PAYMENT_MODES.slice(0, 2);

  return (
    <div className={`grid grid-cols-2 ${compact ? "gap-2" : "gap-3"}`}>
      {modes.map(({ value, label, Icon }) => (
        <button
          key={value}
          onClick={() => onChange(value)}
          className={`${compact ? "py-2.5" : "py-3"} rounded-xl font-bold flex items-center justify-center gap-2 border-2 transition-all ${
            mode === value
              ? "border-emerald-500 bg-emerald-50 text-emerald-700"
              : "border-gray-100 bg-white text-gray-500 hover:border-gray-200"
          }`}
        >
          <Icon size={compact ? 16 : 18} /> {label}
        </button>
      ))}
    </div>
  );
}
