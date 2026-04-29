import connectToDatabase from '@/lib/mongodb';
import Fee from '@/models/Fee';
import Attendance from '@/models/Attendance'; // Agar use kar raha hai
import Mark from '@/models/Mark';
import TabFeeExam from './TabFeeExam';

export default async function TabDataLoader({ student, currentTab }) {
  await connectToDatabase();

  // HEAVY LIFTING YAHAN HOGI
  const [fees, totalClassDays, absentDays, marks] = await Promise.all([
    Fee.find({ student: student._id }).sort({ createdAt: -1 }).lean(),
    Attendance.countDocuments({ currentClass: student.currentClass }),
    Attendance.countDocuments({ currentClass: student.currentClass, absentees: student._id }),
    Mark.find({ student: student._id }).sort({ createdAt: -1 }).lean()
  ]);

  // ==========================================
  // SARA MATH YAHAN AAYEGA
  // ==========================================
  
  // Fee Math
  const quarterlyFee = fees.length > 0 ? fees[0].totalAmount : 0;
  const annualFeeExpected = quarterlyFee * 4;
  const totalFeePaid = fees.reduce((sum, fee) => sum + (fee.payments?.reduce((s, p) => s + (p.paidAmount || 0), 0) || 0), 0);
  const netDue = student.isRTE ? 0 : (annualFeeExpected - totalFeePaid);
  const annualPaidPercentage = annualFeeExpected > 0 ? Math.round((totalFeePaid / annualFeeExpected) * 100) : 0;
  
  // Last Payment Date
  const lastFeeDoc = fees.length > 0 ? fees[0] : null; 
  const lastPayment = lastFeeDoc?.payments?.length > 0 ? lastFeeDoc.payments[lastFeeDoc.payments.length - 1] : null;
  const lastPaymentDateStr = lastPayment ? new Date(lastPayment.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No Payments';
  
  // Conflict Label
  let paymentStatusLabel = null;
  if (lastPayment && lastFeeDoc?.dueDate) {
    const payDate = new Date(lastPayment.date);
    const dbDueDate = new Date(lastFeeDoc.dueDate);
    payDate.setHours(0, 0, 0, 0); dbDueDate.setHours(0, 0, 0, 0);
    paymentStatusLabel = payDate <= dbDueDate 
      ? { text: "Paid On-Time", color: "text-emerald-600 bg-emerald-100/50" }
      : { text: "Paid After Due Date", color: "text-amber-600 bg-amber-100/50" };
  }

  // Academics Math
  let cumulativeMax = 0; let cumulativeObtained = 0; let isPureGradeBased = true;
  marks.forEach(exam => {
    exam.subjects?.forEach(sub => {
      if (sub.maxMarks !== null && sub.theoryMarks !== null) {
        cumulativeMax += sub.maxMarks; cumulativeObtained += sub.theoryMarks; isPureGradeBased = false;
      }
    });
  });

  const overallPercentage = cumulativeMax > 0 ? Math.round((cumulativeObtained / cumulativeMax) * 100) : 0;
  
  const getGradeFromPercent = (percent) => {
    if (percent >= 90) return 'A+'; if (percent >= 80) return 'A';
    if (percent >= 70) return 'B'; if (percent >= 60) return 'C';
    if (percent >= 50) return 'D'; return 'E';
  };

  let overallGrade = "N/A"; let performanceText = "N/A";
  if (!isPureGradeBased && cumulativeMax > 0) {
    overallGrade = getGradeFromPercent(overallPercentage);
    performanceText = overallPercentage >= 80 ? "Excellent" : overallPercentage >= 60 ? "Good" : overallPercentage >= 40 ? "Average" : "Needs Work";
  } else if (isPureGradeBased && marks.length > 0 && marks[0].subjects?.length > 0) {
    overallGrade = marks[0].subjects[0].grade || "Pass";
    performanceText = "Satisfactory";
  }

  // Finally return the Client/UI Component
  return (
    <TabFeeExam 
      student={student}
      fees={fees}
      marks={marks}
      studentId={student._id.toString()}
      currentTab={currentTab}
      quarterlyFee={quarterlyFee}
      annualFeeExpected={annualFeeExpected}
      totalFeePaid={totalFeePaid}
      netDue={netDue}
      annualPaidPercentage={annualPaidPercentage}
      lastPaymentDateStr={lastPaymentDateStr}
      paymentStatusLabel={paymentStatusLabel}
      overallPercentage={overallPercentage}
      overallGrade={overallGrade}
      performanceText={performanceText}
      isPureGradeBased={isPureGradeBased}
      cumulativeMax={cumulativeMax}
      getGradeFromPercent={getGradeFromPercent}
    />
  );
}