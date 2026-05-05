"use client";

import { IndianRupee, Loader2, Search } from "lucide-react";

export default function FeeSearchSection({
  inputRef,
  searchQuery,
  setSearchQuery,
  isSearchFocused,
  setIsSearchFocused,
  handleSearchKeyDown,
  searchResults,
  selectedIndex,
  setSelectedIndex,
  isSearching,
  openStudentDrawer,
  openQuickPay,
}) {
  return (
    <>
      {isSearchFocused && searchQuery.length > 0 && (
        <div
          className="fixed inset-0 bg-gray-900/20 backdrop-blur-sm z-30 transition-all duration-300"
          onClick={() => setIsSearchFocused(false)}
        />
      )}

      <section className="flex flex-col md:flex-row gap-4 relative z-40">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none z-50">
            <Search size={28} className="text-emerald-400 transition-colors" />
          </div>

          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search student by name or phone..."
            className="w-full bg-white border-2 border-gray-100 text-gray-900 text-xl font-black rounded-[2rem] pl-16 pr-24 py-5 outline-none focus:ring-4 focus:ring-emerald-50 focus:border-emerald-400 transition-all shadow-sm relative z-40"
          />

          <div className="absolute inset-y-0 right-6 flex items-center pointer-events-none z-50">
            <div className="hidden sm:flex items-center gap-1 bg-gray-100 px-3 py-1.5 rounded-xl border border-gray-200">
              <kbd className="text-xs font-black text-gray-500 font-sans">Ctrl K</kbd>
            </div>
          </div>

          {isSearchFocused && searchQuery.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-3 bg-white/95 backdrop-blur-xl border border-gray-100 rounded-3xl shadow-2xl overflow-hidden max-h-[60vh] overflow-y-auto z-50">
              <div className="p-2">
                {isSearching ? (
                  <div className="p-8 flex flex-col items-center justify-center text-emerald-600">
                    <Loader2 size={32} className="animate-spin mb-3" />
                    <p className="text-sm font-bold text-gray-500">Searching database...</p>
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((student, idx) => {
                    const isSelected = selectedIndex === idx;

                    return (
                      <div
                        key={student.id || student._id || student.srNo || idx}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => openStudentDrawer(student)}
                        className={`p-4 flex items-center justify-between rounded-2xl cursor-pointer transition-all ${
                          isSelected ? "bg-emerald-50 border-emerald-100" : "hover:bg-gray-50 border-transparent"
                        } border`}
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg transition-colors ${
                              isSelected ? "bg-emerald-200 text-emerald-700" : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {student.name?.charAt(0) || "S"}
                          </div>
                          <div>
                            <h4 className="text-base font-extrabold text-gray-900 leading-tight">{student.name}</h4>
                            <p className="text-xs font-bold text-gray-500 mt-0.5">
                              {student.class || "Class"} - SR: {student.srNo || "N/A"}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`text-sm font-black ${student.due > 0 ? "text-rose-500" : "text-emerald-500"}`}>
                            {student.due > 0 ? `Rs.${student.due.toLocaleString()} Due` : "Cleared"}
                          </span>
                          <p
                            className={`text-[10px] font-extrabold uppercase mt-1 transition-opacity ${
                              isSelected ? "opacity-100 text-emerald-600" : "opacity-0 text-blue-500"
                            }`}
                          >
                            Press Enter
                          </p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-8 text-center">
                    <p className="text-gray-400 font-bold">No students found matching "{searchQuery}"</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={openQuickPay}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-5 md:py-0 rounded-[2rem] font-black text-lg flex items-center justify-center gap-3 transition-transform active:scale-95 shadow-md shadow-emerald-200 shrink-0 relative z-40"
        >
          <IndianRupee size={24} /> Quick Collect
        </button>
      </section>
    </>
  );
}
