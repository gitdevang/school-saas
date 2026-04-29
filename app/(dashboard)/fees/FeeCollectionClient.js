"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query"; import {
  Search, Wallet, Banknote, History, Printer, Bell,
  ArrowRight, Zap, Calculator, X, IndianRupee, Loader2,
  CheckCircle2,
  BanknoteArrowUp
} from "lucide-react";
import { useRouter } from "next/navigation";

// "Clerk A ne pay kiya to invalidate usi ke systm me hoga clerk B ko to old data hi show hoga and isiliye chache 1 hr ka nahi rakh sakte"

export default function FeeCollectionClient() {
  const searchInputRef = useRef(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Live Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState(""); // Naya state Tanstack ke liye
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // Quick Collect Modal States
  // Quick Collect Modal States
  const [isQuickPayOpen, setIsQuickPayOpen] = useState(false);
  const [quickPayForm, setQuickPayForm] = useState({ srNo: "", amount: "", mode: "Cash", feeCycle: "", receiptNumber: `REC-${Math.floor(100000 + Math.random() * 900000)}` });

  // Tally Drawer State
  const [isTallyOpen, setIsTallyOpen] = useState(false);
  const [notes, setNotes] = useState({ n500: "", n200: "", n100: "", n50: "", n20: "", n10: "", coins: "" });

  // Dummy Daily Data
  const { data: dashboardStats, isLoading: isStatsLoading } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const res = await fetch('/api/fees/stats');
      if (!res.ok) throw new Error('Failed to fetch stats');
      return res.json();
    },
    refetchInterval: 5 * 60 * 1000, // Har 5 minute mein background mein update hoga
  });

  // Fallback defaults in case data is loading or undefined
  const todayCollection = dashboardStats?.todayCollection || { total: 0, cash: 0, upi: 0, receipts: 0 };
  const quarterStats = dashboardStats?.quarterStats || { collected: 0, pendingAmount: 0 };
  const recentTransactions = dashboardStats?.recentTransactions || [];

  // ==========================================
  // 1. SCROLL LOCK EFFECT
  // ==========================================
  useEffect(() => {
    const isOverlayActive = isQuickPayOpen || isTallyOpen || (isSearchFocused && searchQuery.length > 0);
    if (isOverlayActive) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => { document.body.style.overflow = "unset"; };
  }, [isQuickPayOpen, isTallyOpen, isSearchFocused, searchQuery]);

  // ==========================================
  // 2. KEYBOARD SHORTCUT (Ctrl+K)
  // ==========================================
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ==========================================
  // 3. DEBOUNCING LOGIC FOR TANSTACK
  // ==========================================
  // Jab user type karta hai, hum 300ms wait karte hain fir debouncedQuery update karte hain
  useEffect(() => {
    setSelectedIndex(-1);
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // ==========================================
  // 4. THE MAGIC: TANSTACK QUERY FETCHING
  // ==========================================


  // Naye States: Find Student API ke liye
  const [isFetchingStudent, setIsFetchingStudent] = useState(false);
  const [foundStudent, setFoundStudent] = useState(null);

  const handleFindStudent = async () => {
    if (foundStudent) {
      setFoundStudent(null);
      setQuickPayForm({ ...quickPayForm, amount: "", feeCycle: "", receiptNumber: "" });
      return;
    }

    if (!quickPayForm.srNo.trim()) return;

    setIsFetchingStudent(true);
    try {
      const res = await fetch(`/api/students/searchBySrNo?sr=${encodeURIComponent(quickPayForm.srNo.trim())}`);

      if (!res.ok) throw new Error("Student not found");

      const realData = await res.json();
      setFoundStudent(realData);

      // Agar pending fees hain, toh pehla quarter auto-select karo aur ek Auto Receipt No generate karo
      if (realData.pendingFees && realData.pendingFees.length > 0) {
        setQuickPayForm(prev => ({
          ...prev,
          feeCycle: realData.pendingFees[0].feeCycle,
          amount: realData.pendingFees[0].dueAmount.toString(),
          receiptNumber: `RCPT-${Math.floor(10000 + Math.random() * 90000)}` // Auto-gen prefix
        }));
      } else {
        // Form ko reset rakho (UI ab "All Clear" khud handle karega)
        setQuickPayForm(prev => ({ ...prev, amount: "", feeCycle: "", receiptNumber: "" }));
      }
    } catch (error) {
      alert("No active student found with this SR Number!");
    } finally {
      setIsFetchingStudent(false);
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null); // Success UI track karne ke liye

  // 4. THE PAYMENT FUNCTION
  const handleGenerateReceipt = async () => {
    if (!foundStudent || !quickPayForm.amount || !quickPayForm.receiptNumber) return;

    setIsSubmitting(true);

    try {
      // Find exact fee details from dropdown selection
      const selectedFee = foundStudent.pendingFees.find(f => f.feeCycle === quickPayForm.feeCycle);

      const payload = {
        studentId: foundStudent.studentId,
        feeId: selectedFee.feeId,
        feeCycle: quickPayForm.feeCycle,
        baseAmount: selectedFee.baseAmount,
        paidAmount: Number(quickPayForm.amount),
        paymentMode: quickPayForm.mode,
        receiptNumber: quickPayForm.receiptNumber,
        remarks: "Quick POS"
      };

      const res = await fetch('/api/fees/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to collect fee");

      // SHOW SUCCESS UI
      setSuccessData(data);
      queryClient.invalidateQueries({ queryKey: ['studentSearch'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      router.refresh();

      // REDIRECT AFTER 1.5 SECONDS
      setTimeout(() => {
        router.push(`/print/receipt/${data.feeId}`);
      }, 1500);

    } catch (error) {
      alert(error.message);
      setIsSubmitting(false);
    }
  };

  const normalizedQuery = debouncedQuery.trim().toLowerCase();

  const { data: searchResults = [], isFetching: isSearching } = useQuery({
    // Cache Key ab lowercase mein hai
    queryKey: ['studentSearch', normalizedQuery],
    queryFn: async () => {
      if (!normalizedQuery) return [];

      // API call humesha original text bhejegi, but Cache lowercase par save hoga
      const res = await fetch(`/api/students/searchByName?q=${encodeURIComponent(debouncedQuery.trim())}&limit=5`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: !!normalizedQuery, // Empty search par API hit block
    staleTime: 5 * 60 * 1000, // Search suggestions ko 5 minute tak cache mein zinda rakhna safe hai
  });

  // ==========================================
  // 5. ARROW KEY NAVIGATION
  // ==========================================
  const handleSearchKeyDown = (e) => {
    if (!isSearchFocused || searchResults.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex(prev => (prev < searchResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && searchResults[selectedIndex]) {
        alert(`Opening history for: ${searchResults[selectedIndex].name}`);
        setIsSearchFocused(false);
        setSearchQuery("");
      }
    }
  };

  const calculatedCash =
    (Number(notes.n500) * 500) + (Number(notes.n200) * 200) +
    (Number(notes.n100) * 100) + (Number(notes.n50) * 50) +
    (Number(notes.n20) * 20) + (Number(notes.n10) * 10) + Number(notes.coins);
  const cashDifference = calculatedCash - todayCollection.cash;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans selection:bg-emerald-100">

      {/* HEADER */}
      <div className="bg-white px-6 pt-8 pb-6 border-b border-gray-100 sticky top-0 z-20 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
            Fee Counter <Wallet size={32} className="text-emerald-600 fill-emerald-100" />
          </h1>
          <p className="text-sm font-bold text-gray-400 mt-1 uppercase tracking-widest">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="p-5 w-full max-w-5xl mx-auto space-y-6 mt-4 relative">
        {/* ========================================= */}
        {/* LIVE SEARCH & QUICK PAY BUTTON            */}
        {/* ========================================= */}
        {/* Blur Overlay (Scroll lock is handled in useEffect now) */}
        {isSearchFocused && searchQuery.length > 0 && (
          <div
            className="fixed inset-0 bg-gray-900/20 backdrop-blur-sm z-30 transition-all duration-300"
            onClick={() => setIsSearchFocused(false)}
          ></div>
        )}

        <section className="flex flex-col md:flex-row gap-4 relative z-40">
          <div className="relative flex-1">

            {/* SEARCH ICON Z-INDEX FIXED (z-50 added) */}
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none z-50">
              <Search size={28} className="text-emerald-400 transition-colors" />
            </div>

            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search student by name or phone..."
              className="w-full bg-white border-2 border-gray-100 text-gray-900 text-xl font-black rounded-[2rem] pl-16 pr-24 py-5 outline-none focus:ring-4 focus:ring-emerald-50 focus:border-emerald-400 transition-all shadow-sm relative z-40"
            />

            <div className="absolute inset-y-0 right-6 flex items-center pointer-events-none z-50">
              <div className="hidden sm:flex items-center gap-1 bg-gray-100 px-3 py-1.5 rounded-xl border border-gray-200">
                <kbd className="text-xs font-black text-gray-500 font-sans">Ctrl K</kbd>
              </div>
            </div>

            {/* Live Search Results Dropdown */}
            {isSearchFocused && searchQuery.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-3 bg-white/95 backdrop-blur-xl border border-gray-100 rounded-3xl shadow-2xl overflow-hidden max-h-[60vh] overflow-y-auto z-50">
                <div className="p-2">

                  {isSearching ? (
                    <div className="p-8 flex flex-col items-center justify-center text-emerald-600">
                      <Loader2 size={32} className="animate-spin mb-3" />
                      <p className="text-sm font-bold text-gray-500">Searching database...</p>
                    </div>
                  ) : searchResults.length > 0 ? (
                    searchResults.map((student, idx) => {
                      const isSelected = selectedIndex === idx;
                      return (
                        <div
                          key={student.id}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => alert(`Opening history for: ${student.name}`)}
                          className={`p-4 flex items-center justify-between rounded-2xl cursor-pointer transition-all ${isSelected ? 'bg-emerald-50 border-emerald-100' : 'hover:bg-gray-50 border-transparent'
                            } border`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg transition-colors ${isSelected ? 'bg-emerald-200 text-emerald-700' : 'bg-gray-100 text-gray-500'
                              }`}>
                              {student.name?.charAt(0) || "S"}
                            </div>
                            <div>
                              <h4 className="text-base font-extrabold text-gray-900 leading-tight">{student.name}</h4>
                              <p className="text-xs font-bold text-gray-500 mt-0.5">{student.class || 'Class'} • SR: {student.srNo || 'N/A'}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`text-sm font-black ${student.due > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                              {student.due > 0 ? `₹${student.due.toLocaleString()} Due` : 'Cleared'}
                            </span>
                            <p className={`text-[10px] font-extrabold uppercase mt-1 transition-opacity ${isSelected ? 'opacity-100 text-emerald-600' : 'opacity-0 text-blue-500'
                              }`}>
                              Press Enter ↵
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-8 text-center">
                      <p className="text-gray-400 font-bold">No students found matching "{searchQuery}"</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setIsQuickPayOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-5 md:py-0 rounded-[2rem] font-black text-lg flex items-center justify-center gap-3 transition-transform active:scale-95 shadow-md shadow-emerald-200 shrink-0 relative z-40"
          >
            <IndianRupee size={24} /> Quick Collect
          </button>
        </section>
        {/* ========================================= */}
        {/* 3. THE DESK (Single Cash Box & Radar)     */}
        {/* ========================================= */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* THE MASTER GALLA (Cash Box) */}
          <div className="bg-emerald-600 rounded-[2rem] p-6 sm:p-8 text-white shadow-xl shadow-emerald-600/20 relative overflow-hidden flex flex-col">
            <div className="absolute -right-10 -top-10 text-emerald-500/50 pointer-events-none">
              <IndianRupee size={160} strokeWidth={4} />
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row justify-between sm:items-start gap-4 mb-4">
              <div>
                <span className="text-sm font-black uppercase tracking-widest text-emerald-200 block mb-1">Total Collection (Today)</span>

                {/* LOADER FOR MAIN AMOUNT */}
                {isStatsLoading ? (
                  <div className="h-14 w-40 bg-emerald-500/50 animate-pulse rounded-xl mt-2"></div>
                ) : (
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-4xl font-bold opacity-90">₹</span>
                    <span className="text-5xl sm:text-6xl font-black tracking-tight">{todayCollection.total.toLocaleString()}</span>
                  </div>
                )}
              </div>

              <button
                onClick={() => setIsTallyOpen(true)}
                className="w-full sm:w-auto justify-center bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 text-white px-5 py-3 rounded-2xl flex items-center gap-2 text-sm font-extrabold transition-all"
              >
                <Calculator size={18} /> Tally Cash
              </button>
            </div>

            {/* FOOTER STATS */}
            <div className="relative z-10 mt-auto pt-5 border-t border-emerald-500/50 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
              <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-6">
                <div className="flex items-center gap-2">
                  <Banknote size={20} className="text-emerald-200" />
                  <span className="text-base font-bold text-emerald-100">
                    Cash: {isStatsLoading ? <span className="inline-block h-4 w-12 bg-emerald-500/50 animate-pulse rounded align-middle ml-1"></span> : <span className="text-white">₹{todayCollection.cash.toLocaleString()}</span>}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap size={20} className="text-emerald-200" />
                  <span className="text-base font-bold text-emerald-100">
                    Online: {isStatsLoading ? <span className="inline-block h-4 w-12 bg-emerald-500/50 animate-pulse rounded align-middle ml-1"></span> : <span className="text-white">₹{todayCollection.upi.toLocaleString()}</span>}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:ml-auto">
                <span className="text-base font-bold text-emerald-100">
                  Receipts: {isStatsLoading ? <span className="inline-block h-4 w-6 bg-emerald-500/50 animate-pulse rounded align-middle ml-1"></span> : <span className="text-white">{todayCollection.receipts}</span>}
                </span>
              </div>
            </div>
          </div>

          {/* QUARTERLY RADAR */}
          <div className="bg-white border-2 border-gray-100 rounded-[2rem] p-6 sm:p-8 shadow-sm flex flex-col justify-center">
            <h3 className="text-lg font-black text-gray-900 mb-1">Q1 Dues Radar</h3>
            <p className="text-sm font-bold text-gray-500 mb-6">April - June 2026</p>

            <div className="flex justify-between items-end mb-3">
              {isStatsLoading ? (
                <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-lg"></div>
              ) : (
                <span className="text-4xl font-black text-gray-900">{quarterStats.collected}% <span className="text-base font-bold text-gray-500">Collected</span></span>
              )}
              <span className="text-sm font-black text-rose-500 uppercase tracking-widest">
                {isStatsLoading ? '...' : `${100 - quarterStats.collected}% PENDING`}
              </span>
            </div>

            <div className="w-full h-5 bg-gray-100 rounded-full overflow-hidden shadow-inner flex mb-6">
              {/* Progress bar animation */}
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-1000 ease-out"
                style={{ width: isStatsLoading ? '0%' : `${quarterStats.collected}%` }}
              ></div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-rose-50 p-5 rounded-2xl border border-rose-100 gap-4">
              <div>
                <p className="text-sm font-black uppercase text-rose-400 tracking-widest mb-1">Amount Stuck</p>
                {isStatsLoading ? (
                  <div className="h-8 w-28 bg-rose-200 animate-pulse rounded-lg mt-1"></div>
                ) : (
                  <p className="text-2xl font-black text-rose-600">₹{quarterStats.pendingAmount.toLocaleString()}</p>
                )}
              </div>
              <button className="w-full sm:w-auto bg-rose-500 hover:bg-rose-600 text-white px-6 py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors">
                <Bell size={18} /> Remind All
              </button>
            </div>
          </div>

        </section>

        {/* ========================================= */}
        {/* RECENT BILLS / LIVE FEED                  */}
        {/* ========================================= */}
        <section>
          <div className="flex items-center justify-between mb-4 px-2">
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Recent Bills / Live Feed</h3>
          </div>

          <div className="bg-white border border-gray-100 rounded-[2rem] shadow-sm overflow-hidden divide-y divide-gray-50">

            {/* LOADING STATE SKELETONS */}
            {isStatsLoading ? (
              Array(3).fill(0).map((_, index) => (
                <div key={index} className="p-4 sm:p-6 flex items-center justify-between animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:flex w-14 h-14 bg-gray-100 rounded-2xl shrink-0"></div>
                    <div>
                      <div className="h-5 w-32 bg-gray-200 rounded-md mb-2"></div>
                      <div className="h-3 w-40 bg-gray-100 rounded-md"></div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="h-6 w-20 bg-gray-200 rounded-md mb-2"></div>
                    <div className="h-4 w-16 bg-gray-100 rounded-md"></div>
                  </div>
                </div>
              ))
            ) : recentTransactions.length > 0 ? (

              /* ACTUAL TRANSACTIONS */
              recentTransactions.map((txn, index) => (
                <div key={index} className="p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:flex w-14 h-14 bg-gray-50 text-gray-500 border border-gray-200 rounded-2xl items-center justify-center shrink-0 font-black text-xl">
                      {txn.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-base sm:text-lg font-extrabold text-gray-900">{txn.name}</h4>
                      <p className="text-xs sm:text-sm font-bold text-gray-500 mt-0.5">{txn.id} • Class: {txn.class}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg sm:text-2xl font-black text-gray-900">+₹{txn.amount.toLocaleString()}</span>
                    <div className="flex items-center justify-end gap-2 mt-1.5">
                      <span className="text-[10px] sm:text-xs font-black text-emerald-700 uppercase bg-emerald-100 px-2.5 py-1 rounded-md">{txn.mode}</span>
                      <span className="text-xs sm:text-sm font-bold text-gray-400">{txn.time}</span>
                    </div>
                  </div>
                </div>
              ))

            ) : (

              /* EMPTY STATE UI (When no bills generated today) */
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

      </div>

      {/* ========================================= */}
      {/* 5. SLIDE-OUT TALLY CALCULATOR             */}
      {/* ========================================= */}
      {/* Backdrop */}
      {isTallyOpen && (
        <div
          className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsTallyOpen(false)}
        ></div>
      )}

      {/* Drawer */}
      <div className={`fixed top-0 right-0 h-full w-full sm:w-120 bg-white shadow-2xl z-50 transform transition-transform duration-300 flex flex-col ${isTallyOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
            <Calculator className="text-emerald-600" /> Cash Register Tally
          </h2>
          <button onClick={() => setIsTallyOpen(false)} className="p-2 text-gray-400 hover:text-rose-500 rounded-full hover:bg-rose-50 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <p className="text-xs font-bold text-gray-500 mb-6">Enter the count of physical notes in your cash drawer.</p>

          {/* Note Inputs */}
          {[500, 200, 100, 50, 20, 10].map((note) => (
            <div key={note} className="flex items-center gap-4">
              <span className="w-16 text-right text-sm font-black text-gray-700">₹{note}</span>
              <span className="text-gray-300 font-bold">×</span>
              <input
                type="number" min="0" placeholder="0"
                value={notes[`n${note}`]}
                onChange={(e) => setNotes({ ...notes, [`n${note}`]: e.target.value })}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 font-bold text-gray-900 outline-none focus:border-emerald-400 focus:bg-white"
              />
              <span className="w-20 text-right text-sm font-black text-emerald-600">
                ₹{(Number(notes[`n${note}`]) || 0) * note}
              </span>
            </div>
          ))}

          <div className="flex items-center gap-4 pt-2">
            <span className="w-16 text-right text-sm font-black text-gray-700">Coins</span>
            <span className="text-gray-300 font-bold">+</span>
            <input
              type="number" min="0" placeholder="Total coin amount"
              value={notes.coins}
              onChange={(e) => setNotes({ ...notes, coins: e.target.value })}
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 font-bold text-gray-900 outline-none focus:border-emerald-400 focus:bg-white"
            />
          </div>
        </div>

        {/* Results Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-bold text-gray-500">System Cash:</span>
            <span className="text-base font-black text-gray-900">₹{todayCollection.cash.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-5">
            <span className="text-sm font-bold text-gray-500">Counted Cash:</span>
            <span className="text-2xl font-black text-emerald-600">₹{calculatedCash.toLocaleString()}</span>
          </div>

          {/* Difference Indicator */}
          <div className={`p-4 rounded-xl flex items-center justify-center font-black text-sm ${cashDifference === 0
            ? 'bg-emerald-100 text-emerald-700'
            : cashDifference > 0
              ? 'bg-blue-100 text-blue-700'
              : 'bg-rose-100 text-rose-700'
            }`}>
            {cashDifference === 0 ? "✅ Cash perfectly matches system!" :
              cashDifference > 0 ? `⚠️ You have ₹${Math.abs(cashDifference).toLocaleString()} EXTRA cash` :
                `❌ You are SHORT by ₹${Math.abs(cashDifference).toLocaleString()}`}
          </div>
        </div>
      </div>
      {/* ========================================= */}
      {/* 6. QUICK COLLECT MODAL (Direct Entry)       */}
      {/* ========================================= */}
      {isQuickPayOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsQuickPayOpen(false)}
          ></div>

          <div className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden relative z-10 animate-in zoom-in-95 duration-200 flex flex-col">

            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-100 bg-emerald-50/50 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-emerald-100 text-emerald-600 p-2 rounded-xl">
                  <Zap size={20} />
                </div>
                <h2 className="text-xl font-black text-gray-900">Quick Receipt</h2>
              </div>
              <button onClick={() => setIsQuickPayOpen(false)} className="p-2 text-gray-400 hover:text-rose-500 rounded-full transition-colors">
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
                  {quickPayForm.receiptNumber} • ₹{quickPayForm.amount}
                </p>
                <div className="flex items-center gap-3 text-emerald-600 bg-emerald-50 px-5 py-3 rounded-2xl font-extrabold text-sm">
                  <Loader2 size={18} className="animate-spin" /> Redirecting to Print Layout...
                </div>
              </div>
            ) : (
              <>
                <div className="p-6 space-y-5">

                  {/* SR NUMBER INPUT WITH FIND/EDIT BUTTON */}
                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Student SR / Roll No.</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={quickPayForm.srNo}
                        onChange={(e) => setQuickPayForm({ ...quickPayForm, srNo: e.target.value })}
                        placeholder="e.g. 1045"
                        disabled={foundStudent !== null} // Lock input if student found
                        className={`flex-1 border-2 text-lg font-bold rounded-2xl px-4 py-3 outline-none transition-all ${foundStudent
                          ? 'bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed'
                          : 'bg-white border-gray-200 text-gray-900 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50'
                          }`}
                        autoFocus
                      />
                      <button
                        onClick={handleFindStudent}
                        disabled={isFetchingStudent || (!foundStudent && !quickPayForm.srNo)}
                        className={`px-5 rounded-2xl font-black text-sm flex items-center justify-center transition-all w-32 shrink-0 ${foundStudent
                          ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100'
                          : 'bg-gray-900 text-white hover:bg-gray-800 shadow-md disabled:opacity-50'
                          }`}
                      >
                        {isFetchingStudent ? <Loader2 size={18} className="animate-spin" /> :
                          foundStudent ? 'Edit SR' : 'Find'}
                      </button>
                    </div>
                  </div>

                  {/* ========================================= */}
                  {/* NO DUES STATE (100% Cleared)                */}
                  {/* ========================================= */}
                  {foundStudent && (!foundStudent.pendingFees || foundStudent.pendingFees.length === 0) && (
                    <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-6 text-center animate-in zoom-in-95 duration-300">
                      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <CheckCircle2 size={32} className="text-emerald-600" />
                      </div>
                      <h3 className="text-xl font-black text-emerald-700">All Dues Cleared!</h3>
                      <p className="text-sm font-bold text-emerald-600/80 mt-1">This student has no pending fees.</p>
                    </div>
                  )}

                  {/* ========================================= */}
                  {/* FEE DETAILS & PAYMENT FORM                  */}
                  {/* ========================================= */}
                  {foundStudent && foundStudent.pendingFees && foundStudent.pendingFees.length > 0 && (
                    <div className="space-y-5 animate-in slide-in-from-bottom-2 duration-300">

                      {/* Receipt Number Input (Editable) */}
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

                      {/* Fee Cycle Dropdown */}
                      <div>
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Fee Cycle (Quarter)</label>
                        <select
                          value={quickPayForm.feeCycle}
                          onChange={(e) => {
                            const selectedFee = foundStudent.pendingFees.find(f => f.feeCycle === e.target.value);
                            setQuickPayForm({
                              ...quickPayForm,
                              feeCycle: e.target.value,
                              amount: selectedFee ? selectedFee.dueAmount.toString() : "0"
                            });
                          }}
                          className="w-full bg-white border-2 border-gray-200 text-gray-900 text-base font-bold rounded-2xl px-4 py-3 outline-none focus:border-emerald-400 cursor-pointer appearance-none"
                        >
                          <option value="" disabled>Select Cycle</option>
                          {foundStudent.pendingFees.map((fee, idx) => (
                            <option key={idx} value={fee.feeCycle}>
                              {fee.feeCycle} (Due: ₹{fee.dueAmount})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Paying Amount */}
                      <div>
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 flex justify-between">
                          <span>Paying Amount (₹)</span>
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

                      {/* Payment Mode */}
                      <div>
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Payment Mode</label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            onClick={() => setQuickPayForm({ ...quickPayForm, mode: 'Cash' })}
                            className={`py-3 rounded-xl font-bold flex items-center justify-center gap-2 border-2 transition-all ${quickPayForm.mode === 'Cash' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'}`}
                          >
                            <Banknote size={18} /> Cash
                          </button>
                          <button
                            onClick={() => setQuickPayForm({ ...quickPayForm, mode: 'UPI' })}
                            className={`py-3 rounded-xl font-bold flex items-center justify-center gap-2 border-2 transition-all ${quickPayForm.mode === 'UPI' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'}`}
                          >
                            <Zap size={18} /> UPI
                          </button>
                          <button
                            onClick={() => setQuickPayForm({ ...quickPayForm, mode: 'Bank' })}
                            className={`py-3 rounded-xl font-bold flex items-center justify-center gap-2 border-2 transition-all ${quickPayForm.mode === 'Bank' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'}`}
                          >
                            <BanknoteArrowUp size={18} /> Bank Transfer
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer (Hide Generate Button if no dues) */}
                {(!foundStudent || (foundStudent.pendingFees && foundStudent.pendingFees.length > 0)) && (
                  <div className="p-6 border-t border-gray-100 bg-gray-50">
                    <button
                      onClick={handleGenerateReceipt} // <-- CLICK HANDLER ADDED HERE
                      disabled={!foundStudent || !quickPayForm.amount || !quickPayForm.receiptNumber || isSubmitting}
                      className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg relative overflow-hidden"
                    >
                      {isSubmitting ? (
                        <><Loader2 size={20} className="animate-spin" /> Processing...</>
                      ) : (
                        <><Printer size={20} /> Generate Receipt</>
                      )}
                    </button>
                  </div>
                )}
              </>)}
          </div>
        </div>
      )}

    </div>
  );
}