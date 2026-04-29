"use client";

import { useState } from "react";
import { MessageCircle, Copy, X, CheckCircle2 } from "lucide-react";

export default function BulkWhatsAppModal({defaultersList}) {
  console.log(defaultersList)
  const [isOpen, setIsOpen] = useState(false);
  const [copiedNumbers, setCopiedNumbers] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  // 1. Extract and format phone numbers (removing spaces, + signs, etc.)
  const rawNumbers = defaultersList.map(student => {
    // Keep only digits
    let num = student.primaryContact.replace(/\D/g, '');
    // Ensure 91 prefix for India if not present (assuming 10 digit local numbers)
    if (num.length === 10) num = `91${num}`;
    return num;
  });

  // Unique numbers only (in case siblings have same number)
  const uniqueNumbers = [...new Set(rawNumbers)];
  const commaSeparatedNumbers = uniqueNumbers.join(', ');

  // 2. Draft a standard polite reminder message
  const draftMessage = `Dear Parent,\n\nThis is a gentle reminder from Saraswati Vidya Mandir. The fee for your ward is currently due for the ongoing academic session.\n\nKindly clear the dues at the earliest to avoid any late fees or inconvenience before the upcoming exams.\n\nIgnore if already paid.\n\nRegards,\nAccounts Office`;

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === 'numbers') {
      setCopiedNumbers(true);
      setTimeout(() => setCopiedNumbers(false), 2000);
    } else {
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2000);
    }
  };

  if (defaultersList.length === 0) return null;

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition-colors shadow-sm text-sm"
      >
        <MessageCircle size={16} /> Remind All ({uniqueNumbers.length})
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl  relative animate-in fade-in duration-200">
            
            <div className="bg-green-50 px-6 py-4 border-b border-green-100 flex justify-between items-center">
              <h3 className="text-lg font-extrabold text-green-900 flex items-center gap-2">
                <MessageCircle size={20} className="text-green-600"/> WhatsApp Broadcast Assistant
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-green-700 hover:text-red-500 transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              
              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg text-xs text-yellow-800 font-medium leading-relaxed">
                <span className="font-bold text-yellow-900">Pro Tip:</span> Since bulk messaging is restricted by WhatsApp without a paid API, use the steps below to quickly send messages using a WhatsApp Broadcast list on your phone.
              </div>

              {/* Step 1: Numbers */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide">Step 1: Copy Contact Numbers</label>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    {uniqueNumbers.length} Unique Contacts
                  </span>
                </div>
                <div className="relative">
                  <div className="w-full h-20 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 font-mono overflow-y-auto break-all">
                    {commaSeparatedNumbers}
                  </div>
                  <button 
                    onClick={() => handleCopy(commaSeparatedNumbers, 'numbers')}
                    className="absolute top-2 right-2 p-1.5 bg-white border border-gray-200 rounded text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-sm"
                    title="Copy Numbers"
                  >
                    {copiedNumbers ? <CheckCircle2 size={16} className="text-green-500" /> : <Copy size={16} />}
                  </button>
                </div>
              </div>

              {/* Step 2: Message */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Step 2: Copy Message Template</label>
                <div className="relative">
                  <textarea 
                    readOnly
                    value={draftMessage}
                    className="w-full h-32 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 font-medium resize-none focus:outline-none"
                  />
                  <button 
                    onClick={() => handleCopy(draftMessage, 'message')}
                    className="absolute top-2 right-2 p-1.5 bg-white border border-gray-200 rounded text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-sm"
                    title="Copy Message"
                  >
                    {copiedMessage ? <CheckCircle2 size={16} className="text-green-500" /> : <Copy size={16} />}
                  </button>
                </div>
              </div>

            </div>

            <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex justify-end">
              <button 
                onClick={() => setIsOpen(false)}
                className="px-6 py-2 bg-gray-200 text-gray-800 font-bold rounded-lg hover:bg-gray-300 transition-colors text-sm"
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}