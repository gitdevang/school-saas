import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import PerformanceClient from "./PerformanceClient";

export default async function MarksPage() {

  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  return (
    <PerformanceClient />
  );
}