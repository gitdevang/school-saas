// app/(dashboard)/students/list/page.js
import connectToDatabase from "@/lib/mongodb";
import Student from "@/models/Student";
import Fee from "@/models/Fee";
import StudentFilters from "@/components/StudentFilter";
import Link from "next/link";
import { ArrowLeft, Eye, CreditCard, MessageCircle, ChevronLeft, ChevronRight } from "lucide-react";

export default async function StudentListPage({ searchParams }) {
  await connectToDatabase();
  const resolvedParams = await searchParams;
  // 1. Extract URL Parameters
  const search = resolvedParams?.search || "";
  const studentClass = resolvedParams?.class || "";
  const showInactive = resolvedParams?.inactive === "true";
  const showRTE = resolvedParams?.rte === "true";
  const showDueFees = resolvedParams?.due === "true";

  // Pagination logic
  const page = parseInt(resolvedParams?.page) || 1;
  const limit = 20; // Ek page par 20 students
  const skip = (page - 1) * limit;

  //Custom Order
  const classOrder = [
    'Nursery', 'LKG', 'UKG',
    '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
    '11th PCM', '11th PCB', '11th Commerce', '11th Arts',
    '12th PCM', '12th PCB', '12th Commerce', '12th Arts'
  ];

  // 2. Build the MongoDB Query Object dynamically
  const query = {};

  // Active / Inactive filter
  query.isActive = showInactive ? false : true;

  // Class filter
  if (studentClass) {
    query.currentClass = studentClass;
  }

  if (showRTE) {
    query.isRTE = true;
  }

  // Global Search (Regex for Name, SR Number, or Father's Name)
  if (search) {
    query.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { srNumber: { $regex: search, $options: "i" } },
      { fatherName: { $regex: search, $options: "i" } }
    ];
  }

  if (showDueFees) {
    const pendingFees = await Fee.find({ 
      status: { $in: ['Pending', 'Partial'] } 
    }).select('student').lean();
    
    // Un baccho ki _id ka array bana liya
    const defaulterIds = pendingFees.map(fee => fee.student);
    
    // Student query mein strict rule laga diya ki sirf inhi _ids ko laao
    query._id = { $in: defaulterIds };
  }

  // 3. Fetch Data & Total Count in parallel for speed
  const studentsRaw = await Student.find(query)
    .skip(skip)
    .limit(limit)
    .lean();

  const students = studentsRaw.sort((a, b) => {
    // Pehle Class ke hisaab se sort karo
    const classDiff = classOrder.indexOf(a.currentClass) - classOrder.indexOf(b.currentClass);
    if (classDiff !== 0) return classDiff;

    // Agar Class same hai, toh Roll Number ke hisaab se sort karo
    if (a.rollNo !== b.rollNo) return a.rollNo - b.rollNo;

    // Agar Roll No bhi same hai (rare case), toh Naam ke hisaab se (A-Z)
    return a.fullName.localeCompare(b.fullName);
  });

  const sanitizedStudents = students.map(student => ({
    ...student,
    _id: student._id.toString(),
    // Agar dateOfBirth hai toh usko string bana do
    dateOfBirth: student.dateOfBirth ? student.dateOfBirth.toISOString() : null,
    createdAt: student.createdAt ? student.createdAt.toISOString() : null,
    updatedAt: student.updatedAt ? student.updatedAt.toISOString() : null,
  }));

  const totalStudents = await Student.countDocuments(query);
  const totalPages = Math.ceil(totalStudents / limit);

  // Helper function for pagination links
  const createPageUrl = (newPage) => {
    const params = new URLSearchParams(Object.entries(resolvedParams || {}));
    params.set("page", newPage.toString());
    return `/students/list?${params.toString()}`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">

      {/* 1. Top Navigation & Header */}
      <div className="flex items-center gap-4 border-b border-gray-100 pb-4">
        <Link href="/students" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft className="text-gray-600" size={24} />
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight uppercase">
            {studentClass ? `Class ${studentClass} Students` : "All Students Directory"}
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Found {totalStudents} records {search && `matching "${search}"`}
          </p>
        </div>
      </div>

      <StudentFilters students={sanitizedStudents} />

      {/* 3. The Data Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* 4. Pagination Header */}
        {totalPages > 1 && (
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <span className="text-sm text-gray-600 font-medium">
              Showing <span className="font-bold text-gray-900">{skip + 1}</span> to <span className="font-bold text-gray-900">{Math.min(skip + limit, totalStudents)}</span> of <span className="font-bold text-gray-900">{totalStudents}</span>
            </span>

            <div className="flex gap-2">
              {page > 1 ? (
                <Link href={createPageUrl(page - 1)} className="px-3 py-1.5 border border-gray-300 rounded-md bg-white text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-1">
                  <ChevronLeft size={16} /> Prev
                </Link>
              ) : (
                <button disabled className="px-3 py-1.5 border border-gray-200 rounded-md bg-gray-100 text-gray-400 text-sm font-medium flex items-center gap-1 cursor-not-allowed">
                  <ChevronLeft size={16} /> Prev
                </button>
              )}

              {page < totalPages ? (
                <Link href={createPageUrl(page + 1)} className="px-3 py-1.5 border border-gray-300 rounded-md bg-white text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-1">
                  Next <ChevronRight size={16} />
                </Link>
              ) : (
                <button disabled className="px-3 py-1.5 border border-gray-200 rounded-md bg-gray-100 text-gray-400 text-sm font-medium flex items-center gap-1 cursor-not-allowed">
                  Next <ChevronRight size={16} />
                </button>
              )}
            </div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500 font-bold">
                <th className="p-4">SR / Roll</th>
                <th className="p-4">Student Info</th>
                <th className="p-4">Class & Sec</th>
                <th className="p-4">Parents</th>
                <th className="p-4">Contact</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.length > 0 ? (
                students.map((student) => (
                  <tr key={student._id.toString()} className="hover:bg-blue-50/50 transition-colors group">
                    {/* SR & Roll No */}
                    <td className="p-4">
                      <div className="text-sm font-bold text-gray-900">{student.srNumber}</div>
                      <div className="text-xs text-gray-500 mt-0.5">Roll: {student.rollNo || '-'}</div>
                    </td>

                    {/* Avatar & Name */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${student.gender === 'Female' ? 'bg-pink-100 text-pink-600' : 'bg-blue-100 text-blue-600'}`}>
                          {student.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-gray-900">{student.fullName}</div>
                          <div className="text-xs text-gray-500 mt-0.5 flex gap-2">
                            <span>{student.gender}</span>
                            {student.isRTE && <span className="bg-amber-100 text-amber-700 px-1.5 rounded-sm font-semibold">RTE</span>}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Class */}
                    <td className="p-4">
                      <div className="text-sm font-bold text-gray-900">{student.currentClass}</div>
                      <div className="text-xs text-gray-500 mt-0.5">Section {student.section}</div>
                    </td>

                    {/* Parents */}
                    <td className="p-4">
                      <div className="text-sm font-medium text-gray-900">{student.fatherName}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{student.motherName}</div>
                    </td>

                    {/* Contact */}
                    <td className="p-4">
                      <div className="text-sm font-medium text-gray-900">{student.primaryContact}</div>
                    </td>

                    {/* Actions */}
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                        <Link href={`/students/${student._id}`} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors" title="View Profile">
                          <Eye size={18} />
                        </Link>
                        <button className="p-1.5 text-emerald-600 hover:bg-emerald-100 rounded-md transition-colors" title="Collect Fee">
                          <CreditCard size={18} />
                        </button>
                        {/* Direct WhatsApp Link Trick */}
                        <a href={`https://wa.me/${student.primaryContact.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="p-1.5 text-green-500 hover:bg-green-100 rounded-md transition-colors" title="Message on WhatsApp">
                          <MessageCircle size={18} />
                        </a>
                      </div>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-gray-500 font-medium">
                    No students found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}