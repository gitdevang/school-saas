"use client";
import { Printer } from 'lucide-react';

export default function PrintButton() {
  return (
    <button 
      onClick={() => window.print()} 
      className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg font-bold shadow-sm hover:bg-blue-700 transition-colors"
    >
      <Printer size={18} /> Print Receipt
    </button>
  );
}