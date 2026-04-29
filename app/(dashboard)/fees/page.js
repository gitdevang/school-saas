// app/fees/page.js (Server Component)
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import FeeCollectionClient from "./FeeCollectionClient";

export default async function TeacherDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) redirect('/login');

  const userId = session.user.id;

  // 3. Pass only the userId to the Client Component
  return <FeeCollectionClient />;
}