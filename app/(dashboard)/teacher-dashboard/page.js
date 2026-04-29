// app/teacher-dashboard/page.js (Server Component)
// Note: Apne actual NextAuth session fetcher ko yahan import kar lena
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import TeacherDashboardClient from "./TeacherDashboardClient";

export default async function TeacherDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) redirect('/login');

  const userId = session.user.id;

  // 3. Pass only the userId to the Client Component
  return <TeacherDashboardClient userId={userId} />;
}