// app/(dashboard)/page.js
import connectToDatabase from "@/lib/mongodb";
import Student from "@/models/Student";
import Fee from "@/models/Fee";
import Attendance from "@/models/Attendance";
import { Users, UserCheck, Wallet, AlertCircle } from "lucide-react";
import DashboardCharts from "@/components/DashboardCharts";
import Mark from "@/models/Mark";

// Ye page Server Component hai, toh hum direct DB query yahan likh sakte hain
export default async function DashboardHome() {
  await connectToDatabase();

  // 1. Fetching Total Students
  const totalStudents = await Student.countDocuments({ isActive: true });

  // 2. Fetching Quarter-1 Fees Data
  const feesPipeline = await Fee.aggregate([
    { $match: { feeCycle: 'Quarter-1' } },
    {
      $group: {
        _id: null,
        totalExpected: { $sum: "$totalAmount" },
        // Magic fix: Inner $sum array ke items ko jodta hai, Outer $sum sabhi students ko jodta hai
        totalCollected: { $sum: { $sum: "$payments.paidAmount" } }
      }
    }
  ]);

  const feeStats = feesPipeline[0] || { totalExpected: 1, totalCollected: 0 };

  // Safe percentage calculation jisse NaN ya Infinity na aaye
  const feeCollectedPercent = feeStats.totalExpected > 0
    ? Math.round((feeStats.totalCollected / feeStats.totalExpected) * 100)
    : 0;

  // 3. Pending Defaulters Count
  const defaultersCount = await Fee.countDocuments({ feeCycle: 'Quarter-1', status: { $in: ['Pending', 'Partial'] } });

  // 4. Latest Attendance (Pichle working day ki)
  const latestAttendance = await Attendance.findOne().sort({ date: -1 });
  let attendancePercent = 100;
  let absenteesCount = 0;
  if (latestAttendance && totalStudents > 0) {
    absenteesCount = latestAttendance.absentees?.length || 0;
    // Note: In real app, we calculate against that specific class strength, but for global dashboard overview:
    attendancePercent = Math.round(((totalStudents - absenteesCount) / totalStudents) * 100);
  }

  // Aaj ki Date Format (e.g., "Monday, 11 April 2026")
  const todayDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  // ==========================================
  // DATA PIPELINE 1: Fee Defaulters By Class
  // ==========================================
  const rawDefaulters = await Fee.aggregate([
    { $match: { feeCycle: 'Quarter-1', status: { $in: ['Pending', 'Partial'] } } },
    { $lookup: { from: 'students', localField: 'student', foreignField: '_id', as: 'studentData' } },
    { $unwind: "$studentData" },
    { $group: { _id: "$studentData.currentClass", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 6 } // Top 6 Defaulter Classes
  ]);

  const feeDefaultersData = rawDefaulters.map(d => ({
    className: d._id,
    defaulters: d.count
  }));

  // ==========================================
  // DATA PIPELINE 2: 30-Day Attendance Trend
  // ==========================================
  const rawAttendance = await Attendance.aggregate([
    {
      $group: {
        _id: "$date",
        totalAbsentees: { $sum: { $size: "$absentees" } }
      }
    },
    { $sort: { _id: 1 } } // Oldest to Newest
  ]);

  const attendanceTrendData = rawAttendance.map(d => {
    // Format date as "10 Apr"
    const dateObj = new Date(d._id);
    const dateStr = dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

    // Calculate daily percentage
    const percent = totalStudents > 0 ? Math.round(((totalStudents - d.totalAbsentees) / totalStudents) * 100) : 0;

    return { date: dateStr, percentage: percent };
  });

  // ==========================================
  // DATA PIPELINE 3: Academic Drop-offs (FA-1)
  // ==========================================
  const rawAcademics = await Mark.aggregate([
    { $match: { examTitle: 'FA-1' } },
    { $unwind: "$subjects" },
    // Sirf written numbers ka average nikalenge (Grades wale chhod kar)
    { $match: { "subjects.theoryMarks": { $ne: null } } },
    { $group: { _id: "$subjects.subjectName", avg: { $avg: "$subjects.theoryMarks" } } }
  ]);

  const academicData = rawAcademics.map(d => ({
    subject: d._id,
    avgMark: parseFloat(d.avg.toFixed(1))
  }));

  return (
    <div className="space-y-6">

      {/* 1. The Welcome Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
            Welcome back, Principal Sir 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            {todayDate} • Quarter 1 is active
          </p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          {/* Mobile me ye buttons full width ho jayenge */}
          <button className="flex-1 md:flex-none px-4 py-2 bg-blue-50 text-blue-700 font-semibold rounded-lg hover:bg-blue-100 transition-colors text-sm border border-blue-200">
            Send Notice
          </button>
          <button className="flex-1 md:flex-none px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-sm shadow-sm">
            + New Admission
          </button>
        </div>
      </div>

      {/* 2. The 4 Pillars (Pulse Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

        {/* Card 1: Total Students */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-xl">
            <Users size={28} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-semibold mb-1">Total Students</p>
            <h3 className="text-2xl font-bold text-gray-900">{totalStudents}</h3>
          </div>
        </div>

        {/* Card 2: Today's Attendance */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-xl">
            <UserCheck size={28} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-semibold mb-1">Latest Attendance</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-gray-900">{attendancePercent}%</h3>
              <span className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full">Good</span>
            </div>
          </div>
        </div>

        {/* Card 3: Fee Collection */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
          <div className="p-4 bg-indigo-50 text-indigo-600 rounded-xl">
            <Wallet size={28} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-semibold mb-1">Q1 Fee Collected</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-gray-900">{feeCollectedPercent}%</h3>
            </div>
          </div>
        </div>

        {/* Card 4: Urgent Defaulters */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border-red-100 flex items-center gap-4 transition-transform hover:-translate-y-1 bg-linear-to-br from-white to-red-50/30">
          <div className="p-4 bg-red-100 text-red-600 rounded-xl">
            <AlertCircle size={28} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-sm text-red-600 font-semibold mb-1">Fee Defaulters</p>
            <h3 className="text-2xl font-bold text-gray-900">{defaultersCount}</h3>
            <p className="text-xs text-red-500 mt-1 font-medium">Needs Attention</p>
          </div>
        </div>

      </div>
      <DashboardCharts
        feeData={feeDefaultersData}
        attendanceData={attendanceTrendData}
        academicData={academicData}
      />
    </div>
  );
}