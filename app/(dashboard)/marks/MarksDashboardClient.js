"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PenSquare, ShieldCheck, ChevronRight, BookOpen, AlertCircle, CheckCircle, XCircle, Lock, Loader2 } from "lucide-react";

export default function MarksDashboardClient({ managedClasses, classTeacher }) {
  const router = useRouter();

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState("entry");
  const [examType, setExamType] = useState("FA");
  const [examTitle, setExamTitle] = useState("FA-1");

  // Audit State (Tab 2)
  const [auditData, setAuditData] = useState(null);
  const [isAuditLoading, setIsAuditLoading] = useState(false);

  const [debouncedExamTitle, setDebouncedExamTitle] = useState(examTitle);

  useEffect(() => {
    // Jab bhi examTitle change hoga, ek 600ms ka timer start hoga
    const handler = setTimeout(() => {
      setDebouncedExamTitle(examTitle);
    }, 600); // 0.6 seconds delay

    return () => {
      clearTimeout(handler);
    };
  }, [examTitle]);

  // Parse Class Teacher Info (e.g., "10th-A" -> "10th", "A")
  const [auditClass, auditSection] = classTeacher ? classTeacher.split('-') : [null, null];

  const isBoardTeacher = managedClasses.some(cls => {
    const classNameStr = typeof cls === 'string' ? cls : cls.className;
    return ['5th', '8th', '10th', '12th'].some(board => classNameStr.includes(board));
  });

  // Auto-fetch Audit Data when Tab changes to 'audit' or Exam changes
  useEffect(() => {
    if (activeTab === "audit" && auditClass && auditSection) {
      fetchAuditData();
    }
  }, [activeTab, examType, debouncedExamTitle, auditClass, auditSection]);

  const fetchAuditData = async () => {
    setIsAuditLoading(true);
    try {
      const res = await fetch(`/api/marks/audit?className=${auditClass}&section=${auditSection}&examType=${examType}&examTitle=${encodeURIComponent(debouncedExamTitle)}`);
      if (!res.ok) throw new Error("Failed to fetch audit data");
      const data = await res.json();
      setAuditData(data);
    } catch (error) {
      console.error(error);
      alert("Error loading class audit.");
    } finally {
      setIsAuditLoading(false);
    }
  };

  // Calculate Pending Status Logic
  let totalPending = 0;
  let totalExpected = 0;

  if (auditData && auditData.expectedSubjects && auditData.auditGrid) {
    const subjectsCount = auditData.expectedSubjects.length;
    totalExpected = auditData.totalStudents * subjectsCount;

    let totalSubmitted = 0;
    auditData.auditGrid.forEach(student => {
      // Sirf wahi subjects count karo jo expected mein hain
      const validSubmissions = student.submittedSubjects.filter(sub => auditData.expectedSubjects.includes(sub));
      totalSubmitted += validSubmissions.length;
    });

    totalPending = totalExpected - totalSubmitted;
  }

  const isReadyToLock = totalPending === 0 && totalExpected > 0;

// Handle Lock Function
  const handleLockReportCards = async () => {
    if (!isReadyToLock) return;
    
    const confirmLock = confirm(`Are you sure you want to LOCK ${examTitle} marks for ${classTeacher}? Subject teachers will no longer be able to edit them.`);

    if (confirmLock) {
      try {
        const payload = {
          className: auditClass,
          section: auditSection,
          examType: examType,
          examTitle: debouncedExamTitle, // Use debounced version here too
          academicYear: "2026-27"
        };

        const res = await fetch("/api/marks/lock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || "Failed to lock records.");

        alert("Success: " + data.message);
        
        // Refresh the audit table to show locked state (optional, if you want to add a lock icon in UI)
        fetchAuditData(); 
        
      } catch (err) {
        console.error(err);
        alert("Error: " + err.message);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-24 md:pb-8">

      {/* HEADER & TABS */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm w-full">
        <div className="px-4 py-4 flex justify-between items-start">
          <div>
            <h1 className="text-xl font-black text-gray-900 tracking-tight">Marks & Grading</h1>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-0.5">Academic Session 2026-27</p>
          </div>
        </div>

        {classTeacher && (
          <div className="flex px-4 pb-0 space-x-4">
            <button
              onClick={() => setActiveTab("entry")}
              className={`flex items-center gap-2 pb-3 text-sm font-bold border-b-2 transition-colors ${activeTab === "entry" ? "border-blue-600 text-blue-700" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
            >
              <PenSquare size={16} /> Enter Marks
            </button>
            <button
              onClick={() => setActiveTab("audit")}
              className={`flex items-center gap-2 pb-3 text-sm font-bold border-b-2 transition-colors ${activeTab === "audit" ? "border-blue-600 text-blue-700" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
            >
              <ShieldCheck size={16} /> Class Incharge
            </button>
          </div>
        )}
      </div>

      <div className="p-4 w-full max-w-3xl mx-auto mt-2">
        <div className="bg-white py-4 px-10 rounded-xl border border-gray-200 mb-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className=" flex items-center gap-4 w-full">
            <span className="text-sm font-bold text-gray-600">Select Exam Type:</span>
            <select
              value={examType}
              onChange={(e) => {
                setExamType(e.target.value);
                setExamTitle(e.target.value);
              }}
              className="bg-gray-50 border border-gray-200 text-gray-900 text-sm font-bold rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {isBoardTeacher
                ? ['FA', 'SA', 'Half-Yearly', 'Yearly', 'Pre-Board', 'Board-Sessional'].map((exam, id) => (
                  <option key={id} value={exam}>{exam}</option>
                ))
                : ['FA', 'SA', 'Half-Yearly', 'Yearly'].map((exam, id) => (
                  <option key={id} value={exam}>{exam}</option>
                ))
              }

            </select>
          </div>
            <div className="flex items-center gap-4 w-full">
              <span className="text-sm font-bold text-gray-600">Exam Title</span>
              <input
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                disabled={examType === "Half-Yearly" || examType === "Yearly" || examType === "Pre-Board" || examType === "Board-Sessional"}
                type="text"
                placeholder="e.g. FA-1, 12th Board Sessionals"
                className="bg-white border border-blue-300 text-gray-900 text-sm font-bold rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
        </div>
        {/* ========================================= */}
        {/* TAB 1: ENTER MARKS */}
        {/* ========================================= */}
        {activeTab === "entry" && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-3xl">
            <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3 ml-1">Classes You Teach</h2>
            <div className="space-y-3">
              {managedClasses.length === 0 ? (
                <div className="text-center p-6 bg-gray-100 rounded-xl text-gray-500 text-sm font-medium">
                  No classes assigned to you.
                </div>
              ) : (
                managedClasses.map((cls, index) => {
                  const isString = typeof cls === 'string';
                  const displayTitle = isString ? cls : `${cls.className}-${cls.section}`;
                  const displaySubject = isString ? "General" : cls.subject;

                  return (
                    <button
                      key={index}
                      onClick={() => router.push(`/marks/entry?class=${displayTitle}&subject=${displaySubject}&examType=${examType}&examTitle=${examTitle}`)}
                      className="w-full bg-white border border-gray-200 p-4 rounded-2xl flex items-center justify-between shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-left"
                    >
                      <div className="flex items-center gap-4">
                        <div className="bg-blue-50 p-3 rounded-xl">
                          <BookOpen size={20} className="text-blue-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-gray-900">{displayTitle}</h3>
                          <p className="text-sm font-bold text-gray-500">{displaySubject}</p>
                        </div>
                      </div>
                      <div className="bg-gray-50 p-2 rounded-full">
                        <ChevronRight size={18} className="text-gray-400" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ========================================= */}
        {/* TAB 2: CLASS INCHARGE AUDIT */}
        {/* ========================================= */}
        {activeTab === "audit" && classTeacher && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">

            {/* Status Alert */}
            {isAuditLoading ? (
              <div className="flex justify-center p-8"><Loader2 className="animate-spin text-blue-500" size={32} /></div>
            ) : auditData ? (
              <>
                <div className={`border rounded-xl p-4 mb-6 flex items-start gap-3 shadow-sm transition-colors ${isReadyToLock ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
                  }`}>
                  {isReadyToLock ? (
                    <CheckCircle size={24} className="text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle size={24} className="text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <h4 className={`text-sm font-bold ${isReadyToLock ? 'text-emerald-800' : 'text-amber-800'}`}>
                      {isReadyToLock ? 'All Marks Submitted! 🎉' : 'Pending Submissions'}
                    </h4>
                    <p className={`text-xs font-medium mt-1 leading-relaxed ${isReadyToLock ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {isReadyToLock
                        ? `All ${totalExpected} subject entries for ${classTeacher} are complete. You can now lock the report cards.`
                        : `Waiting for subject teachers. There are currently ${totalPending} missing subject entries out of ${totalExpected} for class ${classTeacher}.`}
                    </p>
                  </div>

                  {/* Lock Button (Top Right) */}
                  <button
                    onClick={handleLockReportCards}
                    disabled={!isReadyToLock}
                    className={`shrink-0 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-all shadow-sm ${isReadyToLock
                      ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                      }`}
                  >
                    <Lock size={16} />
                    {isReadyToLock ? "Lock Records" : "Locked"}
                  </button>
                </div>

                {/* Mobile Responsive Horizontal Scroll Table */}
                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="overflow-x-scroll">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500 font-bold">
                          <th className="p-4 whitespace-nowrap">Roll No</th>
                          <th className="p-4 min-w-[150px]">Student Name</th>
                          {auditData.expectedSubjects.map((sub, idx) => (
                            <th key={idx} className="p-4 text-center whitespace-nowrap">{sub}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {auditData.auditGrid.map((student) => (
                          <tr key={student.studentId} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                            <td className="p-4 font-black text-gray-700">{student.rollNo}</td>
                            <td className="p-4 font-bold text-gray-900">{student.name}</td>

                            {/* Dynamic Subject Ticks/Crosses */}
                            {auditData.expectedSubjects.map((sub, idx) => {
                              const isSubmitted = student.submittedSubjects.includes(sub);
                              return (
                                <td key={idx} className="p-4 text-center">
                                  {isSubmitted ? (
                                    <CheckCircle size={20} className="text-emerald-500 mx-auto" />
                                  ) : (
                                    <XCircle size={20} className="text-red-400 mx-auto opacity-50" />
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : null}

          </div>
        )}

      </div>
    </div >
  );
}