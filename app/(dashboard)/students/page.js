// app/(dashboard)/students/page.js
import Link from "next/link";
import { Search, Plus, FileText, Receipt, ChevronRight } from "lucide-react";
import connectToDatabase from "@/lib/mongodb";
import Student from "@/models/Student";

export default async function StudentsOverviewPage() {
  await connectToDatabase();

  // 1. Fetching active students count grouped by class
  const classCountsRaw = await Student.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$currentClass", count: { $sum: 1 } } }
  ]);

  // Convert raw array into a fast lookup object: { "Nursery": 45, "10th": 120, ... }
  const countsMap = classCountsRaw.reduce((acc, curr) => {
    acc[curr._id] = curr.count;
    return acc;
  }, {});

  // 2. Structuring Categories as per Indian School System
  const categories = [
    {
      title: "PRE-PRIMARY",
      classes: ["Nursery", "LKG", "UKG"]
    },
    {
      title: "PRIMARY",
      classes: ["1th", "2th", "3rd", "4th", "5th"]
    },
    {
      title: "SECONDARY",
      classes: ["6th", "7th", "8th"]
    },
    {
      title: "HIGHER SECONDARY",
      classes: ["9th", "10th"]
    },
    {
      title: "SENIOR SECONDARY",
      // Our dummy data has streams appended
      classes: [
        "11th PCM", "11th PCB", "11th Commerce", "11th Arts",
        "12th PCM", "12th PCB", "12th Commerce", "12th Arts"
      ]
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      
      {/* HEADER & GLOBAL SEARCH */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight uppercase">
            Manage Students
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Select a class below to view or edit student records.
          </p>
        </div>

        {/* Native HTML Form for instant routing to list page */}
        <form action="/students/list" method="GET" className="w-full md:w-80 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            name="search"
            placeholder="Search by name or ID..."
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all outline-none shadow-sm"
          />
        </form>
      </div>

      {/* QUICK ACTIONS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
          Quick Actions:
        </span>
        <div className="flex flex-wrap gap-3">
          <Link href="/students/new" className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-sm shadow-sm">
            <Plus size={16} />
            Admit Student
          </Link>
          <Link href={"/students/list?due=true"} className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors text-sm border border-gray-200 shadow-sm">
            <FileText size={16} className="text-gray-400" />
            Check Due-Fee List
          </Link>
          <Link href={"/"} className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors text-sm border border-gray-200 shadow-sm">
            <Receipt size={16} className="text-gray-400" />
            Generate Fee Receipt
          </Link>
        </div>
      </div>

      {/* CLASS CATEGORIES & CARDS */}
      <div className="space-y-10 mt-8">
        {categories.map((category) => {
          // Filter classes that actually have students (or show all if you prefer empty ones to be visible)
          const activeClassesInCat = category.classes.filter(cls => countsMap[cls] > 0);
          
          // Agar us category me koi baccha nahi hai (jaise kisi school me 11th-12th nahi hoti), toh use hide kar do
          if (activeClassesInCat.length === 0) return null;

          return (
            <div key={category.title} className="space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">
                {category.title}
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {activeClassesInCat.map((cls) => (
                  <Link 
                    key={cls} 
                    href={`/students/list?class=${encodeURIComponent(cls)}`}
                    className="group bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex justify-between items-center"
                  >
                    <div>
                      <h4 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {cls}
                      </h4>
                      <p className="text-sm text-gray-500 font-medium mt-1">
                        {countsMap[cls]} Students
                      </p>
                    </div>
                    <ChevronRight className="text-gray-300 group-hover:text-blue-500 transition-colors" size={20} />
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}