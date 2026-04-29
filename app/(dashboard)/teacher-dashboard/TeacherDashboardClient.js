"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sun, AlertTriangle, Clock, ChevronRight, Bell, Calendar, Gift, CheckCircle2, Search, Phone, Loader2, MessageCircle } from "lucide-react";

export default function TeacherDashboardClient({ userId }) {
  const router = useRouter();
  const todayDate = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  // Dummy Notices
  const recentNotices = [
    { id: 1, title: "Half-Day Tomorrow", date: "17 Apr", snippet: "School will close at 12 PM due to heavy rain forecast." },
    { id: 2, title: "Submit Board Forms", date: "15 Apr", snippet: "Last date to submit 10th board registration forms is 20th Apr." }
  ];

  // ==========================================
  // UNIFIED DATA STATE (Teacher Info + Dashboard Data)
  // ==========================================
  const [dashboardData, setDashboardData] = useState({
    teacherName: "Teacher",
    myStudents: [],
    todaysBirthdays: [],
    pendingActions: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Primitive ID string use karne se Infinite Loop ki problem 100% khatam
  useEffect(() => {
    if (userId) {
      fetchDashboardData();
    }
  }, [userId]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      // POST request sirf userId bhej rahi hai
      const res = await fetch("/api/teacher/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });
      
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setDashboardData(data);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center pb-24">
        <Loader2 size={40} className="text-blue-600 animate-spin mb-4" />
        <p className="text-sm font-bold text-gray-500">Loading your command center...</p>
      </div>
    );
  }

  const { teacherName, myStudents, todaysBirthdays, pendingActions, absentees } = dashboardData;
  console.log(dashboardData)

  const filteredStudents = myStudents.filter(student => 
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    student.roll.toString().includes(searchQuery)
  );

  return (
    // Fixed: Removed w-screen overflow-hidden to prevent layout breaking
    <div className="min-h-screen bg-gray-50 pb-24 w-screen overflow-hidden md:w-auto md:overflow-auto">

      {/* ========================================= */}
      {/* 1. THE WELCOME HEADER */}
      {/* ========================================= */}
      <div className="bg-white px-4 pt-6 pb-4 border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-5">
          <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-black text-lg border-2 border-blue-200 shadow-sm shrink-0">
            {teacherName.charAt(0)}
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold text-gray-900 tracking-tight ">
              Good Morning, {teacherName} Sir!
            </h1>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar size={14} className="text-blue-500" /> {todayDate}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================= */}
      {/* 2. PROFESSIONAL CLASS CELEBRATIONS        */}
      {/* ========================================= */}
      {todaysBirthdays.length > 0 && (
        <section className="mt-5 px-3 max-w-3xl mx-auto">
          <div className="bg-white border border-gray-200 rounded-2xl p-3 w-full shadow-sm">
            <div className="flex items-center gap-2 mb-3 ml-1">
              <Gift size={18} className="text-pink-500" />
              <h2 className="text-xs font-black text-gray-600 uppercase tracking-wider">Today's Birthdays ({todaysBirthdays.length})</h2>
            </div>
            {/* Horizontal Scrollable Chips */}
            <div className="flex overflow-x-auto gap-2 pb-1 hide-scrollbar">
              {todaysBirthdays.map((bday, idx) => (
                <div key={idx} className="bg-pink-50 border border-pink-100 px-3 py-1.5 rounded-lg flex items-center gap-2 shrink-0">
                  <span className="w-5 h-5 bg-gradient-to-br from-pink-200 to-purple-200 text-pink-800 rounded-full flex items-center justify-center text-[10px] font-black shrink-0">
                    {bday.charAt(0)}
                  </span>
                  <span className="text-xs font-bold text-pink-900">{bday}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="p-4 w-full max-w-3xl mx-auto mt-2 space-y-6">

        {/* ========================================= */}
        {/* 3. THE SMART ACTION CENTER */}
        {/* ========================================= */}
        <section>
          <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3 ml-1">Action Center</h2>

          {pendingActions.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
              <CheckCircle2 size={24} className="text-emerald-500" />
              <div>
                <h3 className="text-sm font-bold text-emerald-800">You're all caught up!</h3>
                <p className="text-xs font-medium text-emerald-600">Great job, no pending tasks for today.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingActions.map((action, i) => (
                <button
                  key={i}
                  onClick={() => router.push(action.type === 'attendance' ? '/attendance' : '/marks')}
                  className={`w-full text-left p-4 rounded-2xl border shadow-sm flex items-center justify-between transition-all hover:shadow-md active:scale-[0.98] ${action.priority === 'high'
                    ? 'bg-red-50 border-red-200 hover:border-red-300'
                    : 'bg-amber-50 border-amber-200 hover:border-amber-300'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 ${action.priority === 'high' ? 'text-red-500' : 'text-amber-500'}`}>
                      {action.priority === 'high' ? <AlertTriangle size={20} /> : <Clock size={20} />}
                    </div>
                    <div>
                      <h3 className={`text-sm font-bold ${action.priority === 'high' ? 'text-red-800' : 'text-amber-800'}`}>
                        {action.message}
                      </h3>
                      <p className={`text-xs font-bold mt-1 ${action.priority === 'high' ? 'text-red-600' : 'text-amber-700'}`}>
                        Class: {action.class}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={20} className={action.priority === 'high' ? 'text-red-300' : 'text-amber-300'} />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ========================================= */}
        {/* 4. GLOBAL STUDENT SEARCH (NEW)            */}
        {/* ========================================= */}
        <section className="px-4 mt-5 max-w-3xl mx-auto">
        <div className="relative shadow-sm">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any student by name or roll no..."
            className="w-full bg-white border border-gray-200 text-gray-900 text-sm font-bold rounded-2xl pl-11 pr-4 py-3.5 outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
      </section>
        {/* ========================================= */}
        {/* 5. STUDENTS DIRECTORY (NEW)               */}
        {/* ========================================= */}
        <section className="px-4 mt-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-3 ml-1">
          <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider">My Students</h2>
          <button className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1 rounded-full">
            Total: {filteredStudents.length}
          </button>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="max-h-[320px] overflow-y-auto divide-y divide-gray-100">
            {filteredStudents.length === 0 ? (
               <div className="p-6 text-center text-sm font-bold text-gray-400">No students found.</div>
            ) : (
              filteredStudents.map((student) => (
                <div key={student.id} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-center text-sm font-black text-gray-500 shrink-0">
                      {student.roll}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 leading-tight">{student.name}</h4>
                      <p className="text-[11px] font-bold text-gray-500 mt-0.5">Class: {student.class}</p>
                    </div>
                  </div>
                  
                  <button className="p-2 bg-gray-50 text-gray-400 rounded-full hover:bg-green-50 hover:text-green-600 transition-colors">
                    <Phone size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

        {/* ========================================= */}
        {/* 6. OFFICIAL COMMS (NOTICES)               */}
        {/* ========================================= */}
        {recentNotices.length > 0 && (
          <section className="w-full min-w-0">
            <div className="flex items-center justify-between mb-3 ml-1">
              <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider">Recent Notices</h2>
              <button className="text-xs font-bold text-blue-600 hover:text-blue-800">View All</button>
            </div>

            <div className="w-full">
              <div className="flex overflow-x-auto gap-4 pb-2 snap-x hide-scrollbar">
                {recentNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className="min-w-[260px] max-w-[280px] bg-white border border-gray-200 p-4 rounded-2xl shadow-sm snap-start shrink-0 hover:border-blue-300 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="bg-blue-50 p-1.5 rounded-lg text-blue-600">
                        <Bell size={16} />
                      </div>
                      <span className="text-[10px] font-black text-gray-400 uppercase bg-gray-50 px-2 py-1 rounded-md">{notice.date}</span>
                    </div>
                    <h3 className="text-sm font-black text-gray-800 mb-1 leading-tight line-clamp-1">{notice.title}</h3>
                    <p className="text-xs font-medium text-gray-500 line-clamp-2 leading-relaxed">{notice.snippet}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ========================================= */}
        {/* 7. FOCUS RADAR (WhatsApp Integration)     */}
        {/* ========================================= */}
        <section className="w-full min-w-0">
          <div className="flex items-center justify-between mb-3 ml-1">
            <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider">Focus Radar</h2>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-amber-50 px-4 py-3 border-b border-amber-100 flex items-center justify-between">
              <span className="text-xs font-black text-amber-800 uppercase tracking-wide">Today's Absentees (2)</span>
              <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-100 px-2 py-0.5 rounded-md">Action Needed</span>
            </div>

            <div className="divide-y divide-gray-100">
              <div className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-center text-sm font-black text-gray-600 shrink-0">
                    R
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 leading-tight">Rahul Sharma</h4>
                    <p className="text-[11px] font-bold text-gray-500 mt-0.5">10th-A • Absent 3 consecutive days</p>
                  </div>
                </div>

                <button
                  onClick={() => window.open('https://wa.me/919999999999?text=Dear%20Parent...', '_blank')}
                  className="bg-[#25D366]/10 text-[#25D366] p-2.5 rounded-full hover:bg-[#25D366]/20 transition-colors shrink-0"
                  title="Message Parents on WhatsApp"
                >
                  <MessageCircle size={18} className="fill-current" />
                </button>
              </div>

              <div className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-center text-sm font-black text-gray-600 shrink-0">
                    P
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 leading-tight">Priya Singh</h4>
                    <p className="text-[11px] font-bold text-gray-500 mt-0.5">9th-B • Low Attendance (72%)</p>
                  </div>
                </div>

                <button
                  onClick={() => window.open('https://wa.me/919999999999?text=Dear%20Parent...', '_blank')}
                  className="bg-[#25D366]/10 text-[#25D366] p-2.5 rounded-full hover:bg-[#25D366]/20 transition-colors shrink-0"
                >
                  <MessageCircle size={18} className="fill-current" />
                </button>
              </div>
            </div>
          </div>
        </section>

      </div>

      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}