// app/(dashboard)/students/[id]/page.js
import connectToDatabase from "@/lib/mongodb";
import Student from "@/models/Student";
import Fee from "@/models/Fee";
import Attendance from "@/models/Attendance";
import Mark from "@/models/Mark";
import Link from "next/link";
import { ArrowLeft, Edit, CreditCard, MessageCircle, Phone, MapPin, User, Calendar, CheckCircle, AlertCircle, Receipt, Printer } from "lucide-react";
import { notFound } from "next/navigation";
import CollectFeeModal from "@/components/CollectFeeModal";
import TabFeeExam from "@/components/TabFeeExam";

// Helper function to calculate Grade from Percentage
const getGradeFromPercent = (percent) => {
  if (percent >= 90) return 'A+';
  if (percent >= 80) return 'A';
  if (percent >= 70) return 'B';
  if (percent >= 60) return 'C';
  if (percent >= 50) return 'D';
  return 'E';
};

export default async function StudentProfilePage({ params, searchParams }) {
  // Next.js 15+ fix for params
  const resolvedParams = await params;
  const studentId = resolvedParams.id;
  const resolvedSearch = await searchParams;
  const currentTab = resolvedSearch.tab || "academics";

  await connectToDatabase();

  // ==========================================
  // 1. DATA FETCHING (PARALLEL PROMISES FOR SPEED)
  // ==========================================

  // Pehle student ka basic data nikalte hain kyunki baaki queries ispar depend karti hain (e.g., class)
  const student = await Student.findById(studentId).lean();

  if (!student) {
    notFound(); // 404 page dikhayega agar ID galat hui
  }

  // Ab baaki 3 collections se data ek sath (parallel) fetch karte hain
  const [fees, totalClassDays, absentDays, marks] = await Promise.all([
    // A. Fees Data
    Fee.find({ student: studentId }).sort({ createdAt: -1 }).lean(),

    // B. Attendance: Total working days for this class
    Attendance.countDocuments({ currentClass: student.currentClass }),

    // C. Attendance: Days this specific student was absent
    Attendance.countDocuments({ currentClass: student.currentClass, absentees: studentId }),

    // D. Marks Data (Latest exams first)
    Mark.find({ student: studentId }).sort({ createdAt: -1 }).lean()
  ]);

  // ==========================================
  // 2. DATA PROCESSING & MATH
  // ==========================================

  // Attendance Calculation
  const presentDays = totalClassDays - absentDays;
  const attendancePercentage = totalClassDays > 0 ? Math.round((presentDays / totalClassDays) * 100) : 0;

  // Fees Calculation (Handled RTE bug visually)
  let totalFeeExpected = 0;
  let totalFeePaid = 0;

  if (!student.isRTE) {
    fees.forEach(fee => {
      totalFeeExpected += fee.totalAmount || 0;
      const paidInThisCycle = fee.payments?.reduce((sum, p) => sum + (p.paidAmount || 0), 0) || 0;
      totalFeePaid += paidInThisCycle;
    });
  }

  const standardCycles = ['Quarter-1', 'Quarter-2', 'Quarter-3', 'Quarter-4'];
  const baseQuarterlyFee = fees.length > 0 ? fees[0].totalAmount : 0; // Default amount

  const safePendingFees = [];

  standardCycles.forEach(cycle => {
    const existingFee = fees.find(f => f.feeCycle === cycle);

    if (existingFee) {
      // Agar DB mein hai aur paid nahi hai
      if (existingFee.status !== 'Paid') {
        const alreadyPaid = existingFee.payments?.reduce((sum, p) => sum + (p.paidAmount || 0), 0) || 0;
        safePendingFees.push({
          _id: existingFee._id.toString(),
          feeCycle: existingFee.feeCycle,
          totalAmount: existingFee.totalAmount,
          due: existingFee.totalAmount - alreadyPaid,
        });
      }
    } else {
      // Agar DB mein nahi hai (Future Quarter)
      if (baseQuarterlyFee > 0) { // Sirf tabhi dikhao jab standard fee pata ho
        safePendingFees.push({
          _id: `NEW_${cycle}`, // Dummy ID API ko batane ke liye
          feeCycle: cycle,
          totalAmount: baseQuarterlyFee,
          due: baseQuarterlyFee,
        });
      }
    }
  });

  // Formatting Dates
  const dob = new Date(student.dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const admissionDate = new Date(student.admissionDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const quarterlyFee = fees.length > 0 ? fees[0].totalAmount : 0;
  const annualFeeExpected = quarterlyFee * 4;
  const netDue = student.isRTE ? 0 : (annualFeeExpected - totalFeePaid);

  // Progress Bar Percentage
  const annualPaidPercentage = annualFeeExpected > 0 ? Math.round((totalFeePaid / annualFeeExpected) * 100) : 0;

  // Last Payment Date Logic
  const lastFeeDoc = fees.length > 0 ? fees[0] : null;
  const lastPayment = lastFeeDoc?.payments?.length > 0 ? lastFeeDoc.payments[lastFeeDoc.payments.length - 1] : null;

  const lastPaymentDateStr = lastPayment
    ? new Date(lastPayment.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'No Payments';

  // Conflict Solver Logic: Compare ACTUAL payment date with DB's dueDate
  let paymentStatusLabel = null;
  if (lastPayment && lastFeeDoc?.dueDate) {
    const payDate = new Date(lastPayment.date);
    const dbDueDate = new Date(lastFeeDoc.dueDate);

    // Time hata kar sirf Dates compare karne ke liye (taaki exact same day hone par late na bataye)
    payDate.setHours(0, 0, 0, 0);
    dbDueDate.setHours(0, 0, 0, 0);

    paymentStatusLabel = payDate <= dbDueDate
      ? { text: "Paid On-Time", color: "text-emerald-600 bg-emerald-100/50" }
      : { text: "Paid After Due Date", color: "text-amber-600 bg-amber-100/50" };
  }

  // ==========================================
  // ACADEMICS MATH (Overall Stats Calculation)
  // ==========================================
  let cumulativeMax = 0;
  let cumulativeObtained = 0;
  let isPureGradeBased = true; // Assume grade-based until we see marks

  marks.forEach(exam => {
    exam.subjects?.forEach(sub => {
      if (sub.maxMarks !== null && sub.theoryMarks !== null) {
        cumulativeMax += sub.maxMarks;
        cumulativeObtained += sub.theoryMarks;
        isPureGradeBased = false;
      }
    });
  });

  const overallPercentage = cumulativeMax > 0 ? Math.round((cumulativeObtained / cumulativeMax) * 100) : 0;

  let overallGrade = "N/A";
  let performanceText = "N/A";

  if (!isPureGradeBased && cumulativeMax > 0) {
    overallGrade = getGradeFromPercent(overallPercentage);
    if (overallPercentage >= 80) performanceText = "Excellent";
    else if (overallPercentage >= 60) performanceText = "Good";
    else if (overallPercentage >= 40) performanceText = "Average";
    else performanceText = "Needs Work";
  } else if (isPureGradeBased && marks.length > 0 && marks[0].subjects?.length > 0) {
    // Agar choti class ka baccha hai, toh latest exam ke pehle subject ka grade dikha do (ya overall format ho toh wo)
    overallGrade = marks[0].subjects[0].grade || "Pass";
    performanceText = "Satisfactory";
  }
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">

      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-3 text-sm text-gray-500 mb-2">
        <Link href="/students/list" className="hover:text-blue-600 transition-colors flex items-center gap-1">
          <ArrowLeft size={16} /> Back to Directory
        </Link>
        <span>/</span>
        <span className="font-medium text-gray-900">Student Profile</span>
      </div>

      {/* ========================================== */}
      {/* UNIFIED MASTER CARD: Identity & Details    */}
      {/* ========================================== */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200/30 p-6 md:p-8 relative overflow-hidden mb-6">

        {/* 1. Identity & Quick Actions (Top Row) */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">

          <div className="flex items-center gap-5 md:gap-6">
            {/* Avatar */}
            <div className={`w-16 h-16 md:w-20 md:h-20 hrink-0 rounded-full flex items-center justify-center text-2xl md:text-3xl font-extrabold shadow-sm border-2 border-white ${student.gender === 'Female' ? 'bg-pink-50 text-pink-600' : 'bg-blue-50 text-blue-600'}`}>
              {student.fullName.charAt(0).toUpperCase()}
            </div>

            {/* Core Info */}
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">{student.fullName}</h1>
                {student.isActive ? (
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider border border-emerald-100">Active</span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[10px] font-bold uppercase tracking-wider border border-gray-200">Passout</span>
                )}
                {student.isRTE && (
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wider border border-amber-100">RTE</span>
                )}
              </div>
              <p className="text-gray-500 font-medium text-sm flex flex-wrap items-center gap-2">
                <span>Class: {student.currentClass} (Sec {student.section})</span>
                <span className="hidden md:inline w-1 h-1 rounded-full bg-gray-300"></span>
                <span>SR Number: {student.srNumber}</span>
                {student.rollNo && (
                  <>
                    <span className="hidden md:inline w-1 h-1 rounded-full bg-gray-300"></span>
                    <span>Roll No: {student.rollNo}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <a href={`https://wa.me/${student.primaryContact.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-green-50 text-green-700 font-semibold rounded-lg hover:bg-green-100 transition-colors text-sm border border-green-200">
              <MessageCircle size={16} /> WhatsApp
            </a>
            <button className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors text-sm border border-gray-200 shadow-sm">
              <Edit size={16} className="text-gray-400" /> Edit
            </button>
            {!student.isRTE && (
              <CollectFeeModal pendingFees={safePendingFees} studentId={student._id.toString()} />)}
          </div>
        </div>

        <hr className="my-6 border-gray-100 relative z-10" />

        {/* 2. Student Details (Horizontal Grid) */}
        <div className="relative mb-6">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Student Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-12">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <Calendar className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">DOB</p>
                <p className="text-sm font-bold text-gray-900">{dob}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <AlertCircle className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">Blood Group</p>
                <p className="text-sm font-bold text-gray-900">{student.bloodGroup || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <Calendar className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">Admission Date</p>
                <p className="text-sm font-bold text-gray-900">{admissionDate}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <MapPin className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">Gender</p>
                <p className="text-sm font-bold text-gray-900" title={student.gender}>{student.gender}</p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Guardian Details (Horizontal Grid) */}
        <div className="relative">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Guardian Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 xl:flex xl:justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <User className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">Father's Name</p>
                <p className="text-sm font-bold text-gray-900">{student.fatherName}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <User className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">Mother's Name</p>
                <p className="text-sm font-bold text-gray-900">{student.motherName}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <Phone className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">Contact</p>
                <p className="text-sm font-bold text-gray-900">{student.primaryContact}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                <MapPin className="text-gray-500" size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-0.5">Address</p>
                <p className="text-sm font-bold text-gray-900" title={student.address}>{student.address}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* Fee and exam tabbed area           */}
      {/* ========================================== */}
      <TabFeeExam student={student} fees={fees} marks={marks} studentId={student._id.toString()} currentTab={currentTab} quarterlyFee={quarterlyFee} annualFeeExpected={annualFeeExpected} totalFeePaid={totalFeePaid} netDue={netDue} annualPaidPercentage={annualPaidPercentage} lastPaymentDateStr={lastPaymentDateStr} paymentStatusLabel={paymentStatusLabel} overallPercentage={overallPercentage} overallGrade={overallGrade} performanceText={performanceText} isPureGradeBased={isPureGradeBased} cumulativeMax={cumulativeMax} getGradeFromPercent={getGradeFromPercent} />
    </div>
  );
}