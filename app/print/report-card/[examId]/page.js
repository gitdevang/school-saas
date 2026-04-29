// app/print/report-card/[examId]/page.js
import connectToDatabase from '@/lib/mongodb';
import Mark from '@/models/Mark';
import Student from '@/models/Student';
import Link from 'next/link';
import PrintButton from '@/components/PrintButton';

export default async function PrintReportCardPage({ params }) {
  await connectToDatabase();
  const { examId } = await params;
  
  // Populate student data
  const exam = await Mark.findById(examId).populate('student').lean();
  
  if (!exam) {
    return <div className="p-10 text-center text-red-500 font-bold">Report Card not found!</div>;
  }

  const student = exam.student;

  // Smart Math: Check if this exam has numerical marks or is purely grade-based (Pre-Primary)
  let hasNumericalMarks = false;
  let grandTotalMax = 0;
  let grandTotalObtained = 0;

  exam.subjects.forEach(sub => {
    if (sub.maxMarks > 0) hasNumericalMarks = true;
    
    // Sirf scholastic subjects ka total karenge standard format ke liye
    if (sub.subjectCategory !== 'Co-Scholastic') {
      grandTotalMax += (sub.maxMarks || 0);
      const theory = sub.theoryMarks || 0;
      const prac = sub.practicalMarks || 0;
      const sess = sub.sessionalMarks || 0;
      grandTotalObtained += (theory + prac + sess);
    }
  });

  const overallPercent = grandTotalMax > 0 ? ((grandTotalObtained / grandTotalMax) * 100).toFixed(1) : 0;
  const printDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="min-h-screen bg-gray-100 py-8 print:py-0 print:bg-white flex flex-col items-center">
      
      {/* Top Action Bar (Hides during printing) */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-6 print:hidden px-4">
        <Link href={`/students/${student._id}?tab=academics`} className="text-blue-600 font-bold hover:underline text-sm">
          &larr; Back to Profile
        </Link>
        <PrintButton />
      </div>

      {/* A4 Size Paper Container */}
      <div className="w-full max-w-4xl bg-white shadow-xl print:shadow-none print:max-w-full print:w-[210mm] p-10 md:p-14 relative" id="report-card-content">
        
        {/* Double Border Framing for Official Look */}
        <div className="absolute inset-4 border-2 border-gray-800 print:border-gray-800 pointer-events-none" style={{ WebkitPrintColorAdjust: 'exact' }}></div>
        <div className="absolute inset-[1.2rem] border border-gray-300 print:border-gray-300 pointer-events-none" style={{ WebkitPrintColorAdjust: 'exact' }}></div>

        {/* 1. School Header */}
        <div className="text-center border-b-2 border-gray-800 pb-4 mb-6 relative z-10 pt-2">
          <div className="w-20 h-20 bg-gray-100 border-2 border-gray-400 rounded-full mx-auto mb-3 flex items-center justify-center font-black text-gray-400 text-3xl print:border-gray-400">
            LOGO
          </div>
          <h1 className="text-3xl font-black text-gray-900 uppercase tracking-widest">Saraswati Vidya Mandir</h1>
          <p className="text-sm text-gray-700 font-bold mt-1">AFFILIATED TO BOARD OF SECONDARY EDUCATION, RAJASTHAN</p>
          <p className="text-xs text-gray-600 font-medium mt-1">10A, Vaishali Nagar, Subhash Chowk, Jaipur | Ph: +91 98765 43210</p>
        </div>

        <div className="text-center mb-6 relative z-10">
          <span className="bg-gray-800 text-white px-6 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider print:bg-gray-800 print:text-white" style={{ WebkitPrintColorAdjust: 'exact' }}>
            Academic Performance Report
          </span>
          <p className="text-sm font-bold text-gray-800 mt-3 uppercase">{exam.academicYear} | {exam.examTitle}</p>
        </div>

        {/* 2. Student Information Grid */}
        <div className="mb-8 relative z-10">
          <table className="w-full text-left border-2 border-gray-800 print:border-gray-800" style={{ WebkitPrintColorAdjust: 'exact' }}>
            <tbody className="divide-y border-gray-400 text-sm font-bold">
              <tr className="divide-x border-gray-400">
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs w-1/4">Student Name</td>
                <td className="p-2 text-gray-900 w-1/4">{student.fullName}</td>
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs w-1/4">Admission No.</td>
                <td className="p-2 text-gray-900 w-1/4">{student.srNumber}</td>
              </tr>
              <tr className="divide-x border-gray-400">
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs">Class & Section</td>
                <td className="p-2 text-gray-900">{student.currentClass} - {student.section}</td>
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs">Roll Number</td>
                <td className="p-2 text-gray-900">{student.rollNo || '-'}</td>
              </tr>
              <tr className="divide-x border-gray-400">
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs">Father's Name</td>
                <td className="p-2 text-gray-900">{student.fatherName}</td>
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs">Mother's Name</td>
                <td className="p-2 text-gray-900">{student.motherName}</td>
              </tr>
              <tr className="divide-x border-gray-400">
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs">Date of Birth</td>
                <td className="p-2 text-gray-900">{new Date(student.dateOfBirth).toLocaleDateString('en-IN')}</td>
                <td className="p-2 bg-gray-50 text-gray-600 uppercase text-xs">Attendance</td>
                <td className="p-2 text-gray-900">___ / ___ Days</td> {/* Standard placeholder for printed card */}
              </tr>
            </tbody>
          </table>
        </div>

        {/* 3. Marksheet Table */}
        <div className="mb-6 relative z-10">
          <table className="w-full text-center border-2 border-gray-800 print:border-gray-800" style={{ WebkitPrintColorAdjust: 'exact' }}>
            <thead className="bg-gray-100 border-b-2 border-gray-800 print:bg-gray-100">
              <tr className="divide-x border-gray-400 text-[11px] uppercase tracking-wider font-black text-gray-800">
                <th className="p-2 text-left w-1/3">Scholastic Subjects</th>
                {hasNumericalMarks && (
                  <>
                    <th className="p-2">Max</th>
                    <th className="p-2">Theory</th>
                    <th className="p-2">Prac.</th>
                    <th className="p-2">Sess.</th>
                    <th className="p-2">Total</th>
                  </>
                )}
                <th className="p-2">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y border-gray-400">
              {exam.subjects.filter(s => s.subjectCategory !== 'Co-Scholastic').map((sub, idx) => {
                const subTotal = (sub.theoryMarks || 0) + (sub.practicalMarks || 0) + (sub.sessionalMarks || 0);
                
                return (
                  <tr key={idx} className="divide-x border-gray-400 text-sm font-bold text-gray-900">
                    <td className="p-2 text-left uppercase">{sub.subjectName}</td>
                    {hasNumericalMarks && (
                      <>
                        <td className="p-2">{sub.maxMarks || '-'}</td>
                        <td className="p-2">{sub.theoryMarks !== null ? sub.theoryMarks : '-'}</td>
                        <td className="p-2">{sub.practicalMarks !== null ? sub.practicalMarks : '-'}</td>
                        <td className="p-2">{sub.sessionalMarks !== null ? sub.sessionalMarks : '-'}</td>
                        <td className="p-2">{sub.maxMarks ? subTotal : '-'}</td>
                      </>
                    )}
                    <td className="p-2 font-black">{sub.grade || '-'}</td>
                  </tr>
                );
              })}

              {/* Total Row (Only if numbers exist) */}
              {hasNumericalMarks && (
                <tr className="divide-x border-gray-400 bg-gray-100 text-sm font-black text-gray-900 print:bg-gray-100">
                  <td className="p-2 text-right uppercase tracking-wider">Grand Total</td>
                  <td className="p-2">{grandTotalMax}</td>
                  <td colSpan="3" className="p-2 text-right">Marks Obtained:</td>
                  <td className="p-2 text-lg">{grandTotalObtained}</td>
                  <td className="p-2 text-lg">{overallPercent}%</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Co-Scholastic Subjects */}
          {exam.subjects.filter(s => s.subjectCategory === 'Co-Scholastic').length > 0 && (
            <table className="w-full text-center border-2 border-t-0 border-gray-800 print:border-gray-800" style={{ WebkitPrintColorAdjust: 'exact' }}>
               <thead className="bg-gray-50 border-b border-gray-400 print:bg-gray-50">
                <tr className="divide-x border-gray-400 text-[11px] uppercase tracking-wider font-black text-gray-800">
                  <th className="p-2 text-left w-2/3">Co-Scholastic Areas</th>
                  <th className="p-2">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y border-gray-400">
                {exam.subjects.filter(s => s.subjectCategory === 'Co-Scholastic').map((sub, idx) => (
                  <tr key={idx} className="divide-x border-gray-400 text-sm font-bold text-gray-900">
                    <td className="p-2 text-left uppercase">{sub.subjectName}</td>
                    <td className="p-2 font-black">{sub.grade || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* 4. Final Result & Remarks */}
        <div className="flex border-2 border-gray-800 mb-12 relative z-10" style={{ WebkitPrintColorAdjust: 'exact' }}>
          <div className="w-2/3 p-3 border-r-2 border-gray-800 flex flex-col justify-between min-h-20">
            <p className="text-xs uppercase font-bold text-gray-500">Class Teacher's Remarks:</p>
            <p className="text-sm font-bold text-gray-900 italic">{exam.remarks || "Has shown good progress. Keep it up."}</p>
          </div>
          <div className="w-1/3 p-3 bg-gray-100 flex flex-col justify-center items-center print:bg-gray-100">
            <p className="text-xs uppercase font-bold text-gray-500 mb-1">Final Result</p>
            <p className={`text-xl font-black uppercase ${exam.finalStatus === 'Fail' ? 'text-red-600' : 'text-gray-900'}`}>
              {exam.finalStatus}
            </p>
          </div>
        </div>

        {/* 5. Footer Signatures */}
        <div className="flex justify-between items-end mt-16 pt-8 px-4 relative z-10">
          <div className="text-center">
            <p className="text-sm font-bold text-gray-900 mb-8">{printDate}</p>
            <div className="w-32 border-t border-gray-800"></div>
            <p className="text-[10px] uppercase font-bold text-gray-800 mt-2">Date</p>
          </div>
          <div className="text-center">
            <div className="w-40 border-t border-gray-800 mb-2"></div>
            <p className="text-[10px] uppercase font-bold text-gray-800">Class Teacher</p>
          </div>
          <div className="text-center">
            <div className="w-40 border-t border-gray-800 mb-2"></div>
            <p className="text-[10px] uppercase font-bold text-gray-800">Principal / Head</p>
          </div>
        </div>

      </div>
    </div>
  );
}