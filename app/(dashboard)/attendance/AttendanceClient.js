"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Save, Calendar, X, Clock, AlertTriangle, CheckCircle } from "lucide-react";

export default function AttendanceClient({ teacherId, className, section }) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(true);
    const [isSuccess, setIsSuccess] = useState(false); // Success Animation State

    const today = new Date().toLocaleDateString('en-CA');
    const [attendanceDate, setAttendanceDate] = useState(today);
    const [students, setStudents] = useState([]);

    // 1. Auto-Fetch API Call
    useEffect(() => {
        const fetchStudentsAndAttendance = async () => {
            setIsFetching(true);
            try {
                const res = await fetch(`/api/attendance?date=${attendanceDate}&className=${className}&section=${section}`);
                if (!res.ok) throw new Error("Failed to fetch data");
                const data = await res.json();
                setStudents(data.students);
            } catch (error) {
                console.error(error);
            } finally {
                setIsFetching(false);
            }
        };
        fetchStudentsAndAttendance();
    }, [attendanceDate, className, section]);

    // 2. Toggle Logic
    const handleToggle = (studentId) => {
        setStudents(prev => prev.map(student => {
            if (student._id === studentId) {
                if (student.status === "Present") return { ...student, status: "Absent" };
                if (student.status === "Absent") return { ...student, status: "Leave" };
                return { ...student, status: "Present" };
            }
            return student;
        }));
    };

    const totalStudents = students.length;
    const absentees = students.filter(s => s.status === "Absent").length;
    const onLeave = students.filter(s => s.status === "Leave").length;
    const present = totalStudents - absentees - onLeave;

    // 3. Submit + Success Animation + Redirect
    const handleSubmit = async () => {
        setIsLoading(true);

        const payload = {
            date: attendanceDate,
            className: className,
            section: section,
            absentees: students.filter(s => s.status === "Absent").map(s => s._id),
            onLeave: students.filter(s => s.status === "Leave").map(s => s._id),
            markedBy: teacherId // Props se aaya hua ID!
        };
        console.log(payload);

        try {
            const res = await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to save");

            // Sab successful hone par animation dikhao
            setIsSuccess(true);

            // 1.5 seconds wait karo, fir Dashboard par phek do
            setTimeout(() => {
                router.push("/");
            }, 1500);

        } catch (error) {
            console.error(error);
            alert("Error saving attendance.");
            setIsLoading(false);
        }
    };

    // SUCCESS SCREEN UI (Ye tab dikhega jab isSuccess true hoga)
    if (isSuccess) {
        return (
            <div className="min-h-[80vh] flex flex-col items-center justify-center p-4">
                <div className="bg-emerald-50 rounded-full p-6 mb-6">
                    <CheckCircle size={64} className="text-emerald-500" />
                </div>
                <h2 className="text-2xl font-black text-gray-900 mb-2">Attendance Saved!</h2>
                <p className="text-gray-500 font-medium">Redirecting to home...</p>
            </div>
        );
    }
    return (
        <div className="min-h-screen bg-gray-50"> {/* pb-28 for sticky footer space */}

            {/* 1. Header & Date Selection */}
            <div className="bg-white p-8 border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                <h1 className="text-xl font-black text-gray-900 tracking-tight">Class {className} - {section}</h1>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-0.5 mb-4">Mark Daily Attendance</p>

                <div className="flex items-center gap-3 bg-gray-50 p-1.5 rounded-lg border border-gray-200">
                    <Calendar size={18} className="text-blue-600 ml-2 shrink-0" />
                    <input
                        type="date"
                        value={attendanceDate}
                        onChange={(e) => setAttendanceDate(e.target.value)}
                        className="bg-transparent border-none outline-none text-sm font-bold text-gray-800 w-full"
                    />
                </div>
            </div>

            {/* 2. Instructions Banner */}
            <div className="px-4 mt-4">
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 flex items-start gap-3">
                    <AlertTriangle size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-800 font-medium leading-relaxed">
                        All students are marked <strong className="text-emerald-600">Present</strong> by default. Tap on a roll number once to mark <strong className="text-red-600">Absent</strong>, tap again for <strong className="text-amber-600">Leave</strong>.
                    </p>
                </div>
            </div>

            <div className="w-full mt-4 px-4 flex justify-center">
                {isFetching ? <div className="text-sm text-gray-500 h-[40vh] flex items-center justify-center font-bold animate-pulse">Loading students...</div> :
                    <div className="grid grid-cols-4 gap-3 w-full max-w-85 place-items-center">
                        {students.map((student) => {
                            const isPresent = student.status === "Present";
                            const isAbsent = student.status === "Absent";
                            const isLeave = student.status === "Leave";

                            return (
                                <button
                                    key={student._id}
                                    onClick={() => handleToggle(student._id)}
                                    className={`relative flex items-center justify-center w-16 h-16 sm:w-17.5 sm:h-17.5 rounded-2xl border-2 transition-all active:scale-95 ${isPresent ? 'bg-white border-gray-200 shadow-sm hover:bg-blue-50' :
                                        isAbsent ? 'bg-red-50 border-red-500 shadow-md transform scale-105 z-10' :
                                            'bg-amber-50 border-amber-500 shadow-md transform scale-105 z-10'
                                        }`}
                                >
                                    <span className={`text-2xl font-black ${isPresent ? 'text-gray-700' :
                                        isAbsent ? 'text-red-600' : 'text-amber-600'
                                        }`}>
                                        {student.rollNo}
                                    </span>

                                    {/* Status Indicator Icon */}
                                    <div className={`absolute -bottom-2 -right-2 rounded-full bg-white p-0.5 shadow-sm ${isPresent ? 'hidden' : 'block'}`}>
                                        {isAbsent && <X size={16} className="text-red-500 bg-red-100 rounded-full" />}
                                        {isLeave && <Clock size={16} className="text-amber-500 bg-amber-100 rounded-full" />}
                                    </div>
                                </button>
                            );
                        })}

                    </div>}
            </div>

            {!isFetching &&
                <div className="sticky bottom-0 mt-4 w-full bg-white border-t border-gray-200 shadow-[0_-10px_20px_rgba(0,0,0,0.04)] z-20 px-4 py-4">

                    <div className="flex justify-between items-center mb-3 px-2 max-w-sm mx-auto">
                        <div className="text-center w-1/3">
                            <p className="text-[10px] font-bold uppercase text-gray-500">Present</p>
                            <p className="text-lg font-black text-emerald-600">{present}</p>
                        </div>
                        <div className="w-px h-8 bg-gray-200"></div>
                        <div className="text-center w-1/3">
                            <p className="text-[10px] font-bold uppercase text-gray-500">Absent</p>
                            <p className="text-lg font-black text-red-600">{absentees}</p>
                        </div>
                        <div className="w-px h-8 bg-gray-200"></div>
                        <div className="text-center w-1/3">
                            <p className="text-[10px] font-bold uppercase text-gray-500">Leave</p>
                            <p className="text-lg font-black text-amber-500">{onLeave}</p>
                        </div>
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className={`w-full max-w-sm mx-auto flex items-center justify-center gap-2 h-14 rounded-xl text-white font-black text-lg transition-colors shadow-sm ${isLoading ? 'bg-blue-400' : 'bg-blue-600 active:bg-blue-700'
                            }`}
                    >
                        {isLoading ? "Saving..." : (
                            <>
                                <Save size={20} />
                                Submit Attendance
                            </>
                        )}
                    </button>
                </div>}

        </div>
    );
}
