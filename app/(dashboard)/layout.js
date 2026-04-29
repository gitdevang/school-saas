// app/(dashboard)/layout.js
import Sidebar from "@/components/Sidebar";
import BottomNav from "@/components/BottomNav"; // Component import kiya

export default function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      
      {/* Sidebar hamesha left mein rahega (Lekin mobile par HIDDEN) */}
      <div className="hidden md:block">
        <Sidebar />
      </div>
      
      {/* Main Content Area */}
      {/* MAGIC FIX: pb-16 add kiya taaki mobile par content bottom nav ke neeche na chhupe */}
      <main className="flex-1 flex flex-col relative pb-16 md:pb-0">
        
        {/* Yahan hum baad mein ek top header/navbar bhi daal sakte hain */}
        
        <div className="flex-1 overflow-y-auto relative">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (Sirf mobile par dikhega) */}
      <BottomNav />
      
    </div>
  );
}