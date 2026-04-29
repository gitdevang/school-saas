// components/StudentFilters.js
"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, Filter, X, MessageCircle, Printer } from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import BulkWhatsAppModal from "./BulkWhatsappModal";

export default function StudentFilters({students}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
  const [selectedClass, setSelectedClass] = useState(searchParams.get("class") || "");
  const [showInactive, setShowInactive] = useState(searchParams.get("inactive") === "true");
  // Naye Filters
  const [showRTE, setShowRTE] = useState(searchParams.get("rte") === "true");
  const [showDueFees, setShowDueFees] = useState(searchParams.get("due") === "true");

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      const currentUrlSearch = searchParams.get("search") || "";
      const currentUrlClass = searchParams.get("class") || "";
      const currentUrlInactive = searchParams.get("inactive") === "true";
      const currentUrlRTE = searchParams.get("rte") === "true";
      const currentUrlDue = searchParams.get("due") === "true";

      // Prevent URL update if nothing changed
      if (
        searchTerm === currentUrlSearch &&
        selectedClass === currentUrlClass &&
        showInactive === currentUrlInactive &&
        showRTE === currentUrlRTE &&
        showDueFees === currentUrlDue
      ) {
        return;
      }

      const params = new URLSearchParams(searchParams.toString());

      if (searchTerm) params.set("search", searchTerm);
      else params.delete("search");

      if (selectedClass) params.set("class", selectedClass);
      else params.delete("class");

      if (showInactive) params.set("inactive", "true");
      else params.delete("inactive");

      if (showRTE) params.set("rte", "true");
      else params.delete("rte");

      if (showDueFees) params.set("due", "true");
      else params.delete("due");

      params.delete("page");

      router.replace(`${pathname}?${params.toString()}`);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, selectedClass, showInactive, showRTE, showDueFees, pathname, router, searchParams]);

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedClass("");
    setShowInactive(false);
    setShowRTE(false);
    setShowDueFees(false);
    router.replace(pathname);
  };

  const classesList = ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th PCM', '11th PCB', '11th Commerce', '11th Arts', '12th PCM', '12th PCB', '12th Commerce', '12th Arts'];

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex flex-col gap-4">

      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Global Search Input */}
        <div className="relative w-full md:w-96 shrink-0">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search by Name, SR No, or Father's Name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-colors outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Class Filter */}
          <div className="relative w-full sm:w-48">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-4 w-4 text-gray-400" />
            </div>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="block w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm appearance-none bg-white outline-none cursor-pointer"
            >
              <option value="">All Classes</option>
              {classesList.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

          {(searchTerm || selectedClass || showInactive || showRTE || showDueFees) && (
            <button
              onClick={clearFilters}
              className="text-gray-500 hover:text-red-600 transition-colors p-2"
              title="Clear Filters"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Checkbox Filters (Naya Section) */}
      <div className="flex flex-wrap justify-between pt-3 border-t border-gray-100">
        <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-600">
          <input
            type="checkbox"
            checked={showRTE}
            onChange={(e) => setShowRTE(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
          />
          RTE Students Only
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-600">
          <input
            type="checkbox"
            checked={showDueFees}
            onChange={(e) => setShowDueFees(e.target.checked)}
            className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
          />
          <span className="text-red-600">Due Fees Only</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-600">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="w-4 h-4 text-gray-600 rounded focus:ring-gray-500"
          />
          Show Inactive/Passout
        </label>
        </div>
        {showDueFees && <div className={`flex gap-3 w-full sm:w-auto`}>
          {/* WhatsApp Action */}
          <BulkWhatsAppModal defaultersList={students} />

          {/* Print Action */}
          <Link
            href={`/print/due-list?class=${searchParams.class || 'all'}`}
            target="_blank"
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-300 font-bold rounded-lg hover:bg-gray-50 transition-colors shadow-sm text-sm"
          >
            <Printer size={16} /> Print List
          </Link>
        </div>}
      </div>

    </div>
  );
}