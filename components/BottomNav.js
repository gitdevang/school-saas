"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, CalendarCheck, FileSpreadsheet, AlertCircle, MessageCircle, BarChart3, ChartNoAxesCombined } from "lucide-react";

export default function BottomNav() {
  const pathname = usePathname();

  // Teachers ke liye core links
  const navItems = [
    { name: "Home", path: "/", icon: Home },
    { name: "Performance", path: "/performance", icon: ChartNoAxesCombined },
    { name: "Attendance", path: "/attendance", icon: CalendarCheck },
    { name: "Notices", path: "/notices", icon: MessageCircle },
    { name: "Marks", path: "/marks", icon: FileSpreadsheet },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 flex justify-around items-center h-16 z-[100] pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
      {navItems.map((item) => {
        // Active state check karne ke liye (exact match ya sub-route)
        const isActive = pathname === item.path || (item.path !== "/" && pathname.startsWith(item.path));
        const Icon = item.icon;

        return (
          <Link 
            key={item.name} 
            href={item.path} 
            className="flex flex-col items-center justify-center w-full h-full space-y-1 relative"
          >
            {/* Active Indicator Top Line */}
            {isActive && <div className="absolute top-0 w-8 h-1 bg-blue-600 rounded-b-full"></div>}
            
            <Icon 
              size={22} 
              className={`transition-colors duration-200 ${isActive ? 'text-blue-600 stroke-[2.5px]' : 'text-gray-400 stroke-2'}`} 
            />
            <span className={`text-[10px] font-bold transition-colors duration-200 ${isActive ? 'text-blue-700' : 'text-gray-500'}`}>
              {item.name}
            </span>
          </Link>
        );
      })}
    </div>
  );
}