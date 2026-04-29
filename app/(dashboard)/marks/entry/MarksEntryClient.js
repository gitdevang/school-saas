"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle, Save, Zap } from "lucide-react";

export default function MarksEntryClient({ students, classTitle, subject, examType, examTitle }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Quick Fill State
  const [globalMaxMarks, setGlobalMaxMarks] = useState("");
  const [subjectCategory, setSelectedSubjectCategory] = useState("Scholastic");

  // ==========================================
  // SMART DYNAMIC FLAGS (The Magic Engine)
  // ==========================================
  const baseClass = classTitle.split('-')[0].trim(); // e.g., "10th", "11th PCM"

  // 1. Grade Based Check (Pre-primary, Co-Scholastic, or 5th/8th Board Sessionals)
  const isSmallClass = ['Nursery', 'LKG', 'UKG'].includes(baseClass);
  const isGradeBased = isSmallClass ||
    subjectCategory === "Co-Scholastic" ||
    (['5th', '8th'].includes(baseClass) && examType === "Board-Sessional");

  // 2. Sessional Marks Check (10th/12th Boards)
  const showSessional = ['10th', '12th'].some(c => baseClass.includes(c)) && examType === 'Board-Sessional';

  // 3. Practical Marks Check (11th/12th PCM/PCB for major exams)
  const showPractical = ['11th', '12th'].some(c => baseClass.includes(c)) &&
    ['PCM', 'PCB'].some(s => baseClass.includes(s)) &&
    ['Half-Yearly', 'Yearly', 'Pre-Board', 'Board-Sessional'].includes(examType);

  // Initialize Data State (Added new fields)
  const [marksData, setMarksData] = useState(() => {
    const initialState = {};
    students.forEach(student => {
      initialState[student._id] = {
        theoryMarks: "",
        maxMarks: "",
        practicalMarks: "",
        sessionalMarks: "",
        grade: ""
      };
    });
    return initialState;
  });

  // ==========================================
  // REAL-TIME VALIDATION ENGINE
  // ==========================================
const handleMarkChange = (studentId, field, value) => {
    // Validation: Total marks cannot exceed Max Marks
    if (['theoryMarks', 'practicalMarks', 'sessionalMarks'].includes(field)) {
      const max = Number(marksData[studentId].maxMarks);
      
      if (max > 0) {
        // Calculate the projected total
        const newTheory = field === 'theoryMarks' ? Number(value) : Number(marksData[studentId].theoryMarks || 0);
        const newPractical = field === 'practicalMarks' ? Number(value) : Number(marksData[studentId].practicalMarks || 0);
        const newSessional = field === 'sessionalMarks' ? Number(value) : Number(marksData[studentId].sessionalMarks || 0);
        
        const projectedTotal = newTheory + newPractical + newSessional;

        if (projectedTotal > max) {
          setError(`Total marks (${projectedTotal}) cannot exceed Max Marks (${max})`);
          setTimeout(() => setError(""), 5000); 
          return; // Block the input
        }
      }
    }

    setMarksData(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
  };

  const applyMaxMarksToAll = () => {
    if (!globalMaxMarks) return;
    const updatedState = {};
    Object.keys(marksData).forEach(id => {
      updatedState[id] = { ...marksData[id], maxMarks: globalMaxMarks };
    });
    setMarksData(updatedState);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    // Prepare Payload: Only send students who have some data entered
    const studentsPayload = students.map(student => {
      const data = marksData[student._id];
      return {
        studentId: student._id,
        theoryMarks: data.theoryMarks,
        maxMarks: data.maxMarks,
        practicalMarks: data.practicalMarks,
        sessionalMarks: data.sessionalMarks,
        grade: data.grade
      };
    }).filter(data => data.theoryMarks !== "" || data.grade !== "" || data.practicalMarks !== "" || data.sessionalMarks !== "");

    if (studentsPayload.length === 0) {
      setError("Please enter marks/grades for at least one student.");
      setIsLoading(false);
      return;
    }

    const finalPayload = {
      examTitle,
      examType,
      academicYear: "2026-27",
      subjectName: subject,
      subjectCategory: subjectCategory,
      studentsData: studentsPayload
    };

    console.log("Final Payload for API:", finalPayload);

    try {
      const res = await fetch("/api/marks/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(finalPayload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to upload marks.");

      setSuccess(true);
      setTimeout(() => router.push(`/`), 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-24 md:pb-8">

      <div className="bg-white px-4 py-4 border-b border-gray-200 sticky top-0 z-20 shadow-sm flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
          <ArrowLeft size={20} className="text-gray-700" />
        </button>
        <div>
          <h1 className="text-lg font-black text-gray-900 leading-tight">{subject} Marks</h1>
          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{classTitle} • {examType}</p>
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-4 bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
          <AlertCircle size={20} />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {success ? (
        <div className="mx-4 mt-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg p-4 flex items-center gap-3 shadow-sm animate-in fade-in zoom-in">
          <CheckCircle size={20} />
          <span className="text-sm font-medium">Marks uploaded successfully!</span>
        </div>
      ) : (
        <div className="p-4 w-full max-w-4xl mx-auto">

          {/* Quick Fill Bar (Hidden for Grade-based subjects) */}

          <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 shadow-sm">
            <div className={`${isGradeBased ? "opacity-50" : ""}`}>
              <label className="block text-xs font-bold text-blue-800 mb-1">Set Max Marks for all</label>
              <input
                type="number"
                inputMode="numeric"
                value={globalMaxMarks}
                disabled={isGradeBased}
                onChange={(e) => setGlobalMaxMarks(e.target.value)}
                placeholder="e.g. 20"
                className={`w-full bg-white border border-blue-300 text-gray-900 text-sm font-bold rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500 ${isGradeBased ? 'cursor-not-allowed' : ''} `}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-800 mb-1">Subject Category</label>
              <select
                value={subjectCategory}
                onChange={(e) => setSelectedSubjectCategory(e.target.value)}
                className="bg-white border border-blue-300 text-gray-900 text-sm font-bold rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500 w-full"
              >
                <option value="Scholastic">Scholastic</option>
                <option value="Co-Scholastic">Co-Scholastic</option>
              </select>
            </div>
            <button
              onClick={applyMaxMarksToAll}
              disabled={isGradeBased}
              className={`bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-xl md:col-span-2 lg:col-span-1 font-bold flex items-center justify-center gap-2 transition-colors self-end ${isGradeBased ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <Zap size={18} /> Apply
            </button>
          </div>


          {/* Vertical Data Entry List */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-x-auto">

            {/* Dynamic Table Header */}
            <div className="flex gap-2 bg-gray-100 p-3 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase tracking-wider min-w-50">
              <div className="flex-1">Student Info</div>
              <div className="flex justify-end gap-2 w-auto">
                {isGradeBased ? (
                  <div className="w-24 text-center">Grade</div>
                ) : (
                  <>
                    <div className="w-20 text-center">Theory</div>
                    {showPractical && <div className="w-20 text-center">Practical</div>}
                    {showSessional && <div className="w-20 text-center">Sessional</div>}
                    <div className="w-20 text-center">Max</div>
                  </>
                )}
              </div>
            </div>

            {/* Dynamic Rows */}
            {students.map((student) => (
              <div key={student._id} className="flex items-center p-3 border-b border-gray-100 hover:bg-gray-50 transition-colors min-w-50">

                <div className="flex-1 flex items-center gap-3">
                  <span className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full text-xs font-black text-gray-700 shrink-0">
                    {student.rollNo}
                  </span>
                  <span className="text-sm font-bold text-gray-800 truncate">{student.fullName}</span>
                </div>

                <div className="flex justify-end gap-2">
                  {isGradeBased ? (
                    <input
                      type="text"
                      value={marksData[student._id]?.grade}
                      onChange={(e) => handleMarkChange(student._id, 'grade', e.target.value)}
                      className="w-24 bg-white border border-gray-300 text-sm font-black text-gray-900 rounded-lg p-2 outline-none focus:border-blue-500"
                    >
                    </input>
                  ) : (
                    <>
                      <input
                        type="number" inputMode="numeric" placeholder="Th"
                        value={marksData[student._id]?.theoryMarks}
                        onChange={(e) => handleMarkChange(student._id, 'theoryMarks', e.target.value)}
                        className="w-20 bg-white border border-gray-300 text-center text-sm font-black text-gray-900 rounded-lg p-2 outline-none focus:border-blue-500"
                      />
                      {showPractical && (
                        <input
                          type="number" inputMode="numeric" placeholder="Pr"
                          value={marksData[student._id]?.practicalMarks}
                          onChange={(e) => handleMarkChange(student._id, 'practicalMarks', e.target.value)}
                          className="w-20 bg-white border border-gray-300 text-center text-sm font-black text-gray-900 rounded-lg p-2 outline-none focus:border-blue-500"
                        />
                      )}
                      {showSessional && (
                        <input
                          type="number" inputMode="numeric" placeholder="Ses"
                          value={marksData[student._id]?.sessionalMarks}
                          onChange={(e) => handleMarkChange(student._id, 'sessionalMarks', e.target.value)}
                          className="w-20 bg-white border border-gray-300 text-center text-sm font-black text-gray-900 rounded-lg p-2 outline-none focus:border-blue-500"
                        />
                      )}
                      <input
                        type="number" inputMode="numeric" placeholder="Max"
                        value={marksData[student._id]?.maxMarks}
                        onChange={(e) => handleMarkChange(student._id, 'maxMarks', e.target.value)}
                        className="w-20 bg-gray-50 border border-gray-200 text-center text-sm font-bold text-gray-600 rounded-lg p-2 outline-none focus:border-blue-500"
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="sticky bottom-16 md:bottom-0 mt-auto w-full bg-white border-t border-gray-200 shadow-[0_-10px_20px_rgba(0,0,0,0.04)] z-20 px-4 py-4">
        <button
          onClick={handleSubmit}
          disabled={isLoading || success}
          className={`w-full max-w-4xl mx-auto flex items-center justify-center gap-2 h-14 rounded-xl text-white font-black text-lg transition-colors shadow-sm ${isLoading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 active:bg-blue-700'}`}
        >
          {isLoading ? "Saving Data..." : <><Save size={20} /> Save Exam Records</>}
        </button>
      </div>

    </div>
  );
}