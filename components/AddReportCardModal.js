"use client";

import { useState, useEffect } from "react";
import { FileText, X, Plus, Trash2, Save } from "lucide-react";
import { useRouter } from "next/navigation";

export default function AddReportCardModal({ studentId, studentClass }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // SMART DYNAMIC DEFAULTS LOGIC
  // ==========================================

  // 1. Dynamic Academic Year (Based on Current Date)
  const getAcademicYear = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    // India me session April se shuru hota hai
    if (month >= 3) return `${year}-${(year + 1).toString().slice(-2)}`;
    return `${year - 1}-${year.toString().slice(-2)}`;
  };

  // 2. Class-Based Strictness Flags
  // Note: Assuming studentClass comes as exactly "Nursery", "11th PCM", etc.
  const isPrePrimary = ["Nursery", "LKG", "UKG"].includes(studentClass);
  const isSeniorScience = ["11th PCM", "11th PCB", "12th PCM", "12th PCB"].includes(studentClass);
  const isBoardClass = ["5th", "8th", "10th", "12th PCM", "12th PCB", "12th Commerce", "12th Arts"].includes(studentClass);
  const isMiddleBoard = ["5th", "8th"].includes(studentClass);

  // Form State
  const [academicYear, setAcademicYear] = useState(getAcademicYear());
  const [examTitle, setExamTitle] = useState("");
  const [examType, setExamType] = useState("FA");
  const [finalStatus, setFinalStatus] = useState("N/A");

  // Generate initial subjects based on class level
  const getInitialSubjects = () => {
    if (isPrePrimary) {
      return [
        { id: Date.now() + 1, subjectName: "English", subjectCategory: "Scholastic", theoryMarks: "", practicalMarks: "", sessionalMarks: "", maxMarks: "", grade: "", status: "N/A" },
        { id: Date.now() + 2, subjectName: "Hindi", subjectCategory: "Scholastic", theoryMarks: "", practicalMarks: "", sessionalMarks: "", maxMarks: "", grade: "", status: "N/A" },
        { id: Date.now() + 3, subjectName: "Mathematics", subjectCategory: "Scholastic", theoryMarks: "", practicalMarks: "", sessionalMarks: "", maxMarks: "", grade: "", status: "N/A" },
        { id: Date.now() + 4, subjectName: "EVS", subjectCategory: "Scholastic", theoryMarks: "", practicalMarks: "", sessionalMarks: "", maxMarks: "", grade: "", status: "N/A" },
      ];
    }
    return [
      { id: Date.now() + 1, subjectName: "Hindi", subjectCategory: "Scholastic", theoryMarks: "", practicalMarks: "", sessionalMarks: "", maxMarks: "100", grade: "", status: "N/A" },
      { id: Date.now() + 2, subjectName: "English", subjectCategory: "Scholastic", theoryMarks: "", practicalMarks: "", sessionalMarks: "", maxMarks: "100", grade: "", status: "N/A" },
      { id: Date.now() + 3, subjectName: "Mathematics", subjectCategory: "Scholastic", theoryMarks: "", practicalMarks: "", sessionalMarks: "", maxMarks: "100", grade: "", status: "N/A" },
    ];
  };

  const [subjects, setSubjects] = useState(getInitialSubjects());

  // ==========================================
  // STRICTNESS CONTROLLER (Field Disablers)
  // ==========================================

  const isFieldDisabled = (fieldName, subjectCategory) => {
    // Co-scholastic me generally sirf grade lagte hain
    if (subjectCategory === 'Co-Scholastic' && ['theoryMarks', 'practicalMarks', 'sessionalMarks', 'maxMarks'].includes(fieldName)) {
      return true;
    }
    if (isPrePrimary) {
      return ['theoryMarks', 'practicalMarks', 'sessionalMarks', 'maxMarks'].includes(fieldName);
    }
    if (fieldName === 'practicalMarks') {
      return !(isSeniorScience && ['Half-Yearly', 'Yearly', 'Pre-Board', 'Board-Sessional'].includes(examType));
    }
    if (fieldName === 'sessionalMarks') {
      return !isBoardClass;
    }
    if (fieldName === 'grade') {
      if (isMiddleBoard && ['Yearly', 'Board-Sessional'].includes(examType)) return false;
      return false;
    }
    return false;
  };

  // ==========================================
  // EVENT HANDLERS
  // ==========================================

  const addSubjectRow = () => {
    setSubjects([...subjects, {
      id: Date.now(),
      subjectName: "",
      subjectCategory: "Scholastic",
      theoryMarks: "",
      practicalMarks: "",
      sessionalMarks: "",
      maxMarks: isPrePrimary ? "" : "100",
      grade: "",
      status: "N/A"
    }]);
  };

  const removeSubjectRow = (idToRemove) => {
    if (subjects.length > 1) {
      setSubjects(subjects.filter(sub => sub.id !== idToRemove));
    } else {
      setError("At least one subject is required.");
    }
  };

  const handleSubjectChange = (id, field, value) => {
    setSubjects(subjects.map(sub =>
      sub.id === id ? { ...sub, [field]: value } : sub
    ));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const validSubjects = subjects.filter(sub => sub.subjectName.trim() !== "");
    if (validSubjects.length === 0) {
      setError("Please add at least one valid subject.");
      setIsLoading(false);
      return;
    }

    // ==========================================
    // PAYLOAD SANITIZER (The Ultimate Strictness)
    // ==========================================
    // Ye block ensure karega ki jo UI me hidden/disabled hai, wo API ko bheja hi na jaye.
    const sanitizedSubjects = validSubjects.map(sub => {
      const cleanSub = { ...sub };

      // 1. If Pre-Primary OR Co-Scholastic -> Strip out all numerical data strictly
      if (isPrePrimary || cleanSub.subjectCategory === 'Co-Scholastic') {
        cleanSub.maxMarks = "";
        cleanSub.theoryMarks = "";
        cleanSub.practicalMarks = "";
        cleanSub.sessionalMarks = "";
      } else {
        // 2. Strip Practical marks if not applicable
        const isPracticalAllowed = isSeniorScience && ['Half-Yearly', 'Yearly', 'Pre-Board', 'Board-Sessional'].includes(examType);
        if (!isPracticalAllowed) cleanSub.practicalMarks = "";

        // 3. Strip Sessional marks if not applicable
        if (!isBoardClass) cleanSub.sessionalMarks = "";
      }

      return cleanSub;
    });

    try {
      const res = await fetch("/api/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          academicYear,
          examType,
          examTitle,
          subjects: sanitizedSubjects, // Sending sanitized data instead of raw state
          finalStatus
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong while saving records.");
      }

      // Reset & Refresh
      setIsOpen(false);
      setExamTitle("");
      setSubjects(getInitialSubjects());
      setFinalStatus("N/A");
      router.refresh();

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-6 py-2.5 bg-indigo-500 text-white font-bold rounded-lg hover:bg-indigo-600 transition-all shadow-sm"
      >
        <Plus size={18} /> Add New Report Card
      </button>

      {/* Modal Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl overflow-hidden relative flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">

            {/* Header */}
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <FileText size={20} className="text-indigo-600" /> Create Exam Record
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-red-500 transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="p-6 overflow-y-auto">
              <form id="reportCardForm" onSubmit={handleSubmit} className="space-y-6">

                {error && (
                  <div className="p-3 bg-red-50 text-red-700 text-sm font-semibold rounded-lg border border-red-100">
                    {error}
                  </div>
                )}

                {/* Exam Details Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Academic Year</label>
                    <input
                      type="text"
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      placeholder="e.g., 2026-27"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold text-gray-900 bg-gray-50"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Exam Title</label>
                    <input
                      type="text"
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      placeholder="e.g., FA-1, 12th Pre-Board"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold text-gray-900 bg-gray-50"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Exam Type</label>
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
                    >
                      <option value="FA">FA (Formative)</option>
                      <option value="SA">SA (Summative)</option>
                      <option value="Half-Yearly">Half-Yearly</option>
                      <option className={`${!isBoardClass ? "block" : "hidden"}`} value="Yearly">Yearly</option>
                      <option className={`${isBoardClass ? "block" : "hidden"}`} value="Pre-Board">Pre-Board</option>
                      <option className={`${isBoardClass ? "block" : "hidden"}`} value="Board-Sessional">Board-Sessional</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Overall Status</label>
                    <select
                      value={finalStatus}
                      onChange={(e) => setFinalStatus(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
                    >
                      <option value="N/A">N/A (Auto/Manual)</option>
                      <option value="Pass">Pass</option>
                      <option value="Fail">Fail</option>
                      <option value="Promoted">Promoted</option>
                      <option value="Supplementary">Supplementary</option>
                    </select>
                  </div>
                </div>

                <hr className="border-gray-100" />

                {/* Dynamic Subjects Table */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide">Subject Marks & Grades Directory</label>
                    <button type="button" onClick={addSubjectRow} className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-md flex items-center gap-1">
                      <Plus size={14} /> Add Subject
                    </button>
                  </div>

                  <div className="border border-gray-200 rounded-xl overflow-hidden overflow-x-auto">
                    {/* Conditionally adjust min-width based on visible columns */}
                    <table className={`w-full text-left ${isPrePrimary ? 'min-w-150' : 'min-w-250'}`}>
                      <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500 font-bold">
                        <tr>
                          <th className="p-3 w-48">Subject Name</th>
                          <th className="p-3 w-32">Category</th>

                          {/* Conditionally render Numerical Mark Headers */}
                          {!isPrePrimary && (
                            <>
                              <th className="p-3 w-20 text-center">Max</th>
                              <th className="p-3 w-20 text-center">Theory</th>
                              <th className="p-3 w-20 text-center">Pract.</th>
                              <th className="p-3 w-20 text-center">Sess.</th>
                            </>
                          )}

                          <th className="p-3 w-20 text-center">Grade</th>
                          <th className="p-3 w-28 text-center">Status</th>
                          <th className="p-3 w-12 text-center"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {subjects.map((sub, idx) => {
                          const isCoScholastic = sub.subjectCategory === 'Co-Scholastic';

                          return (
                            <tr key={sub.id} className="bg-white hover:bg-gray-50/50 transition-colors">
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={sub.subjectName}
                                  onChange={(e) => handleSubjectChange(sub.id, 'subjectName', e.target.value)}
                                  placeholder="e.g. Physics"
                                  className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 font-semibold text-gray-900"
                                  required
                                />
                              </td>
                              <td className="p-2">
                                <select
                                  value={sub.subjectCategory}
                                  onChange={(e) => handleSubjectChange(sub.id, 'subjectCategory', e.target.value)}
                                  className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 text-gray-600"
                                >
                                  <option value="Scholastic">Scholastic</option>
                                  <option value="Co-Scholastic">Co-Scholastic</option>
                                </select>
                              </td>

                              {/* Conditionally render Numerical Mark Inputs */}
                              {!isPrePrimary && (
                                <>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      value={sub.maxMarks}
                                      onChange={(e) => handleSubjectChange(sub.id, 'maxMarks', e.target.value)}
                                      placeholder="100"
                                      disabled={isFieldDisabled('maxMarks', sub.subjectCategory)}
                                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 text-center disabled:bg-gray-100 disabled:opacity-50"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      value={sub.theoryMarks}
                                      onChange={(e) => handleSubjectChange(sub.id, 'theoryMarks', e.target.value)}
                                      placeholder="Th."
                                      disabled={isFieldDisabled('theoryMarks', sub.subjectCategory)}
                                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 font-bold text-center disabled:bg-gray-100 disabled:opacity-50"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      value={sub.practicalMarks}
                                      onChange={(e) => handleSubjectChange(sub.id, 'practicalMarks', e.target.value)}
                                      placeholder="Pr."
                                      disabled={isFieldDisabled('practicalMarks', sub.subjectCategory)}
                                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 font-bold text-center text-blue-700 bg-blue-50/50 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-50"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      value={sub.sessionalMarks}
                                      onChange={(e) => handleSubjectChange(sub.id, 'sessionalMarks', e.target.value)}
                                      placeholder="Se."
                                      disabled={isFieldDisabled('sessionalMarks', sub.subjectCategory)}
                                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 font-bold text-center text-purple-700 bg-purple-50/50 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-50"
                                    />
                                  </td>
                                </>
                              )}

                              <td className="p-2">
                                <input
                                  type="text"
                                  value={sub.grade}
                                  onChange={(e) => handleSubjectChange(sub.id, 'grade', e.target.value)}
                                  placeholder="e.g. A"
                                  disabled={isFieldDisabled('grade', sub.subjectCategory)}
                                  className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 text-center uppercase font-bold disabled:bg-gray-100 disabled:opacity-50"
                                />
                              </td>
                              <td className="p-2">
                                <select
                                  value={sub.status}
                                  onChange={(e) => handleSubjectChange(sub.id, 'status', e.target.value)}
                                  className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm outline-none focus:border-indigo-500 font-medium"
                                >
                                  <option value="N/A">N/A</option>
                                  <option value="Pass">Pass</option>
                                  <option value="Fail">Fail</option>
                                  <option value="Grace">Grace</option>
                                </select>
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeSubjectRow(sub.id)}
                                  className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                                  title="Remove Subject"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </form>
            </div>

            {/* Footer Actions */}
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex justify-end gap-3 shrink-0">
              <button type="button" onClick={() => setIsOpen(false)} className="px-5 py-2 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-lg transition-colors">
                Cancel
              </button>
              <button type="submit" form="reportCardForm" disabled={isLoading} className={`flex items-center gap-2 px-6 py-2 rounded-lg text-white font-bold transition-all shadow-sm ${isLoading ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                {isLoading ? "Saving..." : <><Save size={16} /> Save Record</>}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}