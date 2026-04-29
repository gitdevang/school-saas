import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import MarksDashboardClient from "./MarksDashboardClient";
import User from "@/models/User";
import connectToDatabase from "@/lib/mongodb"; // Make sure to connect DB

export default async function MarksPage() {
  const session = await getServerSession(authOptions);

  // 1. Session check sabse pehle (Taaki crash na ho)
  if (!session) {
    redirect("/login");
  }

  await connectToDatabase();
  const user = await User.findById(session.user.id).lean();

  if (!user) {
    return <div>User not found. Please contact admin.</div>;
  }

  // ==========================================
  // MAGIC FIX: MongoDB data to Pure JS Object
  // ==========================================
  const managedClasses = JSON.parse(JSON.stringify(user.managedClasses || []));
  const classTeacher = user.classTeacher || null;

  return (
    <MarksDashboardClient 
      managedClasses={managedClasses} 
      classTeacher={classTeacher} 
    />
  );
}