import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route"; // Apna path verify kar lena
import { redirect } from "next/navigation";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import AttendanceClient from "./AttendanceClient"; // Naya client component

export default async function AttendancePage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  await connectToDatabase();
  
  // MAGIC YAHAN HAI: Seedha DB se fresh data
  const user = await User.findById(session.user.id).lean();

  if (!user || !user.classTeacher) {
    return (
      <div className="flex items-center justify-center h-full p-8 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
          <h2 className="text-xl font-black text-gray-800 mb-2">Access Denied</h2>
          <p className="text-gray-500 font-medium">You are not assigned as a Class Teacher.</p>
        </div>
      </div>
    );
  }

  // String split logic ("10th-A" -> className: "10th", section: "A")
  const [className, section] = user.classTeacher.split("-");

  return (
    <AttendanceClient 
      teacherId={user._id.toString()} 
      className={className} 
      section={section} 
    />
  );
}