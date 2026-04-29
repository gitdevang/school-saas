import { redirect } from "next/navigation";
import connectToDatabase from "@/lib/mongodb";
import Student from "@/models/Student";
import MarksEntryClient from "./MarksEntryClient";

export default async function MarksEntryPage({ searchParams }) {
  // URL se query params nikal rahe hain
  const resolvedParams = await searchParams;
  const classNameFull = resolvedParams?.class; // e.g., "10th-A"
  const subject = resolvedParams?.subject; // e.g., "Science"
  const examType = resolvedParams?.examType || "FA"; 
  const examTitle = resolvedParams?.examTitle || "FA-1"; 

  if (!classNameFull || !subject) {
    redirect("/marks"); // Agar direct URL khola toh wapas bhej do
  }

  // "10th-A" ko "10th" aur "A" mein todna
  const [className, section] = classNameFull.split("-");

  await connectToDatabase();

  // Sirf us class ke active students fetch karo, Roll No ke hisaab se sort karke
  const students = await Student.find({ 
    currentClass: className, 
    section: section, 
    isActive: true 
  })
  .select("rollNo fullName")
  .sort({ rollNo: 1 })
  .lean();

  // MongoDB Buffers ko clean JS objects mein convert karna (Pichli wali trick!)
  const cleanStudents = JSON.parse(JSON.stringify(students));

  return (
    <MarksEntryClient 
      students={cleanStudents} 
      classTitle={classNameFull} 
      subject={subject}
      examType={examType}
      examTitle={examTitle}
    />
  );
}