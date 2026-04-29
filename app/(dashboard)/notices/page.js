import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import NoticesClient from "./NoticeClient";
import User from "@/models/User";

export default async function NoticesPage() {

  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }
  const user = await User.findById(session.user.id).lean();
  const managedClasses = JSON.parse(JSON.stringify(user.managedClasses || []));
  const userName = user.name;
  const userId = session.user.id
  const userRole = session.user.role
  return (
    <NoticesClient userId={userId} userName={userName} userRole={userRole} managedClasses={managedClasses}/>
  );
}