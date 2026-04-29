// components/Sidebar.js
"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  console.log(session);

  // Agar session load ho raha hai ya user nahi hai, toh sidebar hide rakho
  if (!session) return null;

  const role = session.user?.role;

  // Har role ke hisaab se unke specific links
  const menuItems = [
    { name: "Dashboard", path: "/", roles: ["super_admin", "admin", "teacher"] },
    
    // Principal / Admin Links
    { name: "Manage Users", path: "/users", roles: ["super_admin"] },
    { name: "Fees Collection", path: "/fees", roles: ["super_admin", "admin"] },
    { name: "Manage Users", path: "/users", roles: ["super_admin", "admin"] },
    { name: "All Students", path: "/students", roles: ["super_admin", "admin"] },
    
    // Teacher Links
    { name: "My Classes", path: "/my-classes", roles: ["teacher"] },
    { name: "Mark Attendance", path: "/attendance", roles: ["teacher"] },
    { name: "Upload Marks", path: "/marks", roles: ["teacher"] },
  ];

  // User ke role ke hisaab se menu filter karo
  const allowedMenus = menuItems.filter((item) => item.roles.includes(role));

  return (
    <div className="hidden md:flex    flex-col w-64 bg-slate-900 text-white min-h-screen max-h-screen sticky left-0 top-0 transition-all">
      {/* Branding */}
      <div className="p-6 border-b border-slate-800 text-center">
        <h1 className="text-2xl font-bold tracking-wider">PORTAL</h1>
        <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest">{role.replace('_', ' ')}</p>
      </div>

      {/* Menu Links */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {allowedMenus.map((menu) => {
          const isActive = pathname === menu.path;
          return (
            <Link
              key={menu.name}
              href={menu.path}
              className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                isActive 
                  ? "bg-blue-600 text-white" 
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {menu.name}
            </Link>
          );
        })}
      </nav>

      {/* Profile & Logout Area */}
      <div className="p-4 border-t border-slate-800">
        <div className="mb-4 px-2">
          <p className="text-sm font-medium truncate">{session.user?.name}</p>
          <p className="text-xs text-slate-400 truncate">{session.user?.email}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded-md text-sm font-semibold transition-colors"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}