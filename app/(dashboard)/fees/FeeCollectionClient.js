"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  CashTallyDrawer,
  CollectionStatsSection,
  FeePageHeader,
  FeeSearchSection,
  FinancialDrawer,
  QuickCollectModal,
} from "@/components/fee-collection";

const emptyCollection = { total: 0, cash: 0, upi: 0, receipts: 0 };
const emptyQuarterStats = { collected: 0, pendingAmount: 0 };
const emptyNotes = { n500: "", n200: "", n100: "", n50: "", n20: "", n10: "", coins: "" };

const generateReceiptNumber = () => `RCPT-${Math.floor(10000 + Math.random() * 90000)}`;

export default function FeeCollectionClient() {
  const searchInputRef = useRef(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const [isQuickPayOpen, setIsQuickPayOpen] = useState(false);
  const [quickPayForm, setQuickPayForm] = useState({
    srNo: "",
    amount: "",
    mode: "Cash",
    feeCycle: "",
    receiptNumber: generateReceiptNumber(),
  });
  const [isFetchingStudent, setIsFetchingStudent] = useState(false);
  const [foundStudent, setFoundStudent] = useState(null);

  const [isTallyOpen, setIsTallyOpen] = useState(false);
  const [notes, setNotes] = useState(emptyNotes);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerStudent, setDrawerStudent] = useState(null);
  const [drawerTab, setDrawerTab] = useState("collect");
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [drawerFinancials, setDrawerFinancials] = useState({ pendingFees: [], history: [], ledgerSummary:{} });
  const [paymentForm, setPaymentForm] = useState({ amount: "", mode: "Cash", feeCycle: "", receiptNumber: "" });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);

  const { data: dashboardStats, isLoading: isStatsLoading } = useQuery({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      const res = await fetch("/api/fees/stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    refetchInterval: 5 * 60 * 1000,
  });

  const todayCollection = dashboardStats?.todayCollection || emptyCollection;
  const quarterStats = dashboardStats?.quarterStats || emptyQuarterStats;
  const recentTransactions = dashboardStats?.recentTransactions || [];

  const openStudentDrawer = (student) => {
    setDrawerStudent(student);
    setDrawerTab("collect");
    setSuccessData(null);
    setIsDrawerOpen(true);
    setIsSearchFocused(false);
    setSearchQuery("");
  };

  useEffect(() => {
    if (!isDrawerOpen || !drawerStudent) return;

    const fetchDetails = async () => {
      setIsFetchingDetails(true);
      try {
        const srNumber = drawerStudent.srNo || drawerStudent.srNumber;
        const res = await fetch(`/api/students/searchBySrNo?sr=${encodeURIComponent(srNumber)}`);

        if (res.ok) {
          const data = await res.json();
          const pendingFees = data.pendingFees || [];
          const history = data.history || [];
          const ledgerSummary = data.ledgerSummary || {};
          setDrawerFinancials({ pendingFees, history, ledgerSummary });

          if (pendingFees.length > 0) {
            setPaymentForm({
              feeCycle: pendingFees[0].feeCycle,
              amount: pendingFees[0].dueAmount.toString(),
              mode: "Cash",
              receiptNumber: generateReceiptNumber(),
            });
          } else {
            setPaymentForm({ amount: "", mode: "Cash", feeCycle: "", receiptNumber: "" });
          }
        }
      } catch (error) {
        console.error("Failed to fetch student details", error);
      } finally {
        setIsFetchingDetails(false);
      }
    };

    fetchDetails();
  }, [isDrawerOpen, drawerStudent]);

  useEffect(() => {
    const isOverlayActive = isQuickPayOpen || isTallyOpen || (isSearchFocused && searchQuery.length > 0) || isDrawerOpen;
    document.body.style.overflow = isOverlayActive ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isQuickPayOpen, isTallyOpen, isSearchFocused, searchQuery, isDrawerOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    setSelectedIndex(-1);
    const handler = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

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
      const pendingFees = realData.pendingFees || [];

      setFoundStudent(realData);

      if (pendingFees.length > 0) {
        setQuickPayForm((prev) => ({
          ...prev,
          feeCycle: pendingFees[0].feeCycle,
          amount: pendingFees[0].dueAmount.toString(),
          receiptNumber: generateReceiptNumber(),
        }));
      } else {
        setQuickPayForm((prev) => ({ ...prev, amount: "", feeCycle: "", receiptNumber: "" }));
      }
    } catch (error) {
      alert("No active student found with this SR Number!");
    } finally {
      setIsFetchingStudent(false);
    }
  };

  const afterSuccessfulPayment = (data) => {
    setSuccessData(data);
    queryClient.invalidateQueries({ queryKey: ["studentSearch"] });
    queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    router.refresh();

    setTimeout(() => {
      router.push(`/print/receipt/${data.feeId}`);
    }, 1500);
  };

  const collectFee = async ({ student, fee, form, remarks }) => {
    const payload = {
      studentId: student._id || student.id || student.studentId,
      feeId: fee.feeId,
      feeCycle: form.feeCycle,
      baseAmount: fee.baseAmount,
      paidAmount: Number(form.amount),
      paymentMode: form.mode,
      receiptNumber: form.receiptNumber,
      remarks,
    };

    const res = await fetch("/api/fees/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to collect fee");
    return data;
  };

  const handleGenerateReceipt = async () => {
    if (!drawerStudent || !paymentForm.amount || !paymentForm.receiptNumber) return;

    setIsSubmitting(true);
    try {
      const selectedFee = drawerFinancials.pendingFees.find((fee) => fee.feeCycle === paymentForm.feeCycle);
      if (!selectedFee) throw new Error("Please select a valid fee cycle.");

      const data = await collectFee({
        student: drawerStudent,
        fee: selectedFee,
        form: paymentForm,
        remarks: "Quick POS (Drawer)",
      });

      afterSuccessfulPayment(data);
    } catch (error) {
      alert(error.message);
      setIsSubmitting(false);
    }
  };

  const handleQuickGenerateReceipt = async () => {
    if (!foundStudent || !quickPayForm.amount || !quickPayForm.receiptNumber) return;

    setIsSubmitting(true);
    try {
      const selectedFee = foundStudent.pendingFees?.find((fee) => fee.feeCycle === quickPayForm.feeCycle);
      if (!selectedFee) throw new Error("Please select a valid fee cycle.");

      const data = await collectFee({
        student: foundStudent,
        fee: selectedFee,
        form: quickPayForm,
        remarks: "Quick POS (Direct)",
      });

      afterSuccessfulPayment(data);
    } catch (error) {
      alert(error.message);
      setIsSubmitting(false);
    }
  };

  const normalizedQuery = debouncedQuery.trim().toLowerCase();

  const { data: searchResults = [], isFetching: isSearching } = useQuery({
    queryKey: ["studentSearch", normalizedQuery],
    queryFn: async () => {
      if (!normalizedQuery) return [];

      const res = await fetch(`/api/students/searchByName?q=${encodeURIComponent(debouncedQuery.trim())}&limit=5`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: !!normalizedQuery,
    staleTime: 5 * 60 * 1000,
  });

  const handleSearchKeyDown = (e) => {
    if (!isSearchFocused || searchResults.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < searchResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && searchResults[selectedIndex]) {
        openStudentDrawer(searchResults[selectedIndex]);
      }
    }
  };

  const calculatedCash =
    Number(notes.n500) * 500 +
    Number(notes.n200) * 200 +
    Number(notes.n100) * 100 +
    Number(notes.n50) * 50 +
    Number(notes.n20) * 20 +
    Number(notes.n10) * 10 +
    Number(notes.coins);
  const cashDifference = calculatedCash - todayCollection.cash;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans selection:bg-emerald-100">
      <FeePageHeader />

      <div className="p-5 w-full max-w-5xl mx-auto space-y-6 mt-4 relative">
        <FeeSearchSection
          inputRef={searchInputRef}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isSearchFocused={isSearchFocused}
          setIsSearchFocused={setIsSearchFocused}
          handleSearchKeyDown={handleSearchKeyDown}
          searchResults={searchResults}
          selectedIndex={selectedIndex}
          setSelectedIndex={setSelectedIndex}
          isSearching={isSearching}
          openStudentDrawer={openStudentDrawer}
          openQuickPay={() => {
            setSuccessData(null);
            setIsQuickPayOpen(true);
          }}
        />

        <CollectionStatsSection
          todayCollection={todayCollection}
          quarterStats={quarterStats}
          recentTransactions={recentTransactions}
          isStatsLoading={isStatsLoading}
          openTally={() => setIsTallyOpen(true)}
        />
      </div>

      <CashTallyDrawer
        isOpen={isTallyOpen}
        notes={notes}
        setNotes={setNotes}
        todayCollection={todayCollection}
        calculatedCash={calculatedCash}
        cashDifference={cashDifference}
        onClose={() => setIsTallyOpen(false)}
      />

      <QuickCollectModal
        isOpen={isQuickPayOpen}
        onClose={() => setIsQuickPayOpen(false)}
        successData={successData}
        quickPayForm={quickPayForm}
        setQuickPayForm={setQuickPayForm}
        foundStudent={foundStudent}
        isFetchingStudent={isFetchingStudent}
        handleFindStudent={handleFindStudent}
        handleGenerateReceipt={handleQuickGenerateReceipt}
        isSubmitting={isSubmitting}
      />

      <FinancialDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        drawerStudent={drawerStudent}
        drawerTab={drawerTab}
        setDrawerTab={setDrawerTab}
        successData={successData}
        isFetchingDetails={isFetchingDetails}
        drawerFinancials={drawerFinancials}
        paymentForm={paymentForm}
        setPaymentForm={setPaymentForm}
        handleGenerateReceipt={handleGenerateReceipt}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
