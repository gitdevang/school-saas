import connectToDatabase from '@/lib/mongodb';
import Fee from '@/models/Fee';
import PrintButton from '@/components/PrintButton';

export default async function PrintDueListPage({ searchParams }) {
  await connectToDatabase();
  
  // URL parameter nikal rahe hain (e.g., ?class=all ya ?class=10th)
  const queryClass = await searchParams?.class || 'all';

  // 1. Fetch all fees that are NOT paid
  const pendingFees = await Fee.find({ status: { $ne: 'Paid' } })
    .populate('student')
    .lean();

  // 2. Data Processing: Aggregating total due per student & Grouping by Class
  const classGroups = {};
  let grandTotalDueAllClasses = 0;

  pendingFees.forEach(fee => {
    const student = fee.student;
    if (!student || student.isRTE || !student.isActive) return; // Ignore passouts and RTE

    // Check if we need a specific class or all
    if (queryClass !== 'all' && student.currentClass !== queryClass) return;

    const classKey = `${student.currentClass} - ${student.section}`;

    // Math: Kitna bacha hai is fee doc mein
    const totalExpected = fee.totalAmount + (fee.lateFeeApplied || 0);
    const totalPaid = fee.payments?.reduce((sum, p) => sum + (p.paidAmount || 0), 0) || 0;
    const dueAmount = totalExpected - totalPaid;

    if (dueAmount > 0) {
      // Initialize class group if not exists
      if (!classGroups[classKey]) {
        classGroups[classKey] = {
          students: {},
          classTotalDue: 0
        };
      }

      // Initialize student inside the class group if not exists
      if (!classGroups[classKey].students[student._id]) {
        classGroups[classKey].students[student._id] = {
          name: student.fullName,
          fatherName: student.fatherName,
          contact: student.primaryContact,
          rollNo: student.rollNo || '-',
          totalDue: 0
        };
      }

      // Add due amount
      classGroups[classKey].students[student._id].totalDue += dueAmount;
      classGroups[classKey].classTotalDue += dueAmount;
      grandTotalDueAllClasses += dueAmount;
    }
  });

  // Convert object to array and sort alphabetically by Class Name
  const sortedClasses = [
    'Nursery - A', 'Nursery - B', 'LKG - A', 'LKG - B', 'UKG - A', 'UKG - B',
    '1st - A', '1st - B', '2nd - A', '2nd - B', '3rd - A', '3rd - B', '4th - A', '4th - B', '5th - A', '5th - B',
    '6th - A', '6th - B', '7th - A', '7th - B', '8th - A', '8th - B', '9th - A', '9th - B', '10th - A', '10th - B',
    '11th PCM - A', '11th PCM - B', '11th PCB - A', '11th PCB - B', '11th Commerce - A', '11th Commerce - B', '11th Arts - A', '11th Arts - B',
    '12th PCM - A', '12th PCM - B', '12th PCB - A', '12th PCB - B', '12th Commerce - A', '12th Commerce - B', '12th Arts - A', '12th Arts - B'
  ];

  const printDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  // Filter classes that actually have pending fees
  const classesWithData = sortedClasses.filter(className => classGroups[className]);

  // Handle Empty State
  if (classesWithData.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-10 bg-white rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-2xl font-black text-gray-900 mb-2">No Defaulters Found 🎉</h2>
          <p className="text-gray-500">All dues are clear for {queryClass === 'all' ? 'all classes' : `Class ${queryClass}`}.</p>
        </div>
      </div>
    );
  }

  return (
    // FIX 1: Added 'print:block' to kill flexbox during printing
    <div className="min-h-screen bg-gray-200 py-8 print:py-0 print:bg-white flex flex-col items-center print:block">
      
      {/* Top Action Bar */}
      <div className="w-full max-w-[210mm] mx-auto flex justify-between items-center mb-6 print:hidden px-4 bg-white p-4 rounded-xl shadow-sm">
        <div>
          <h2 className="font-bold text-gray-800">Print Defaulters List</h2>
          <p className="text-xs text-gray-500">Filter: {queryClass === 'all' ? 'All Classes' : `Class ${queryClass}`}</p>
        </div>
        <PrintButton />
      </div>

      {/* Main Print Container */}
      <div className="w-full max-w-[210mm] mx-auto bg-white shadow-xl print:shadow-none print:w-full print:max-w-none">
        
        {classesWithData.map((className, index) => {
          const classData = classGroups[className];
          const studentsList = Object.values(classData.students).sort((a, b) => a.name.localeCompare(b.name));

          return (
            /* FIX 2: Bulletproof inline style for Page Break */
            <div 
              key={className} 
              className="p-10 md:p-14 print:py-10 print:px-8"
              style={index > 0 ? { pageBreakBefore: 'always' } : {}}
            >
              
              {/* Header for the specific class */}
              <div className="border-b-2 border-gray-800 pb-4 mb-6">
                <div className="flex justify-between items-end">
                  <div>
                    <h1 className="text-2xl font-black text-gray-900 uppercase tracking-widest">Saraswati Vidya Mandir</h1>
                    <p className="text-sm font-bold text-gray-700 mt-1">Fee Defaulters List</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-black text-red-600 bg-red-50 px-3 py-1 rounded inline-block border border-red-100 print:border-none print:bg-transparent" style={{ WebkitPrintColorAdjust: 'exact' }}>
                      Class: {className}
                    </p>
                    <p className="text-xs font-bold text-gray-600 mt-2">Date: {printDate}</p>
                  </div>
                </div>
              </div>

              {/* Data Table for the class */}
              <table className="w-full text-left border-collapse border-2 border-gray-800 print:border-gray-800 mb-6">
                <thead className="bg-gray-100 print:bg-gray-100 border-b-2 border-gray-800" style={{ WebkitPrintColorAdjust: 'exact' }}>
                  <tr>
                    <th className="p-3 text-xs font-bold text-gray-800 uppercase w-12 text-center border-r border-gray-400">S.No</th>
                    <th className="p-3 text-xs font-bold text-gray-800 uppercase border-r border-gray-400">Student Name</th>
                    <th className="p-3 text-xs font-bold text-gray-800 uppercase border-r border-gray-400">Father's Name</th>
                    <th className="p-3 text-xs font-bold text-gray-800 uppercase border-r border-gray-400">Contact</th>
                    <th className="p-3 text-xs font-bold text-gray-800 uppercase text-right">Total Due (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-300">
                  {studentsList.map((student, sIdx) => (
                    <tr key={sIdx} className="text-sm">
                      <td className="p-2 text-center font-medium text-gray-600 border-r border-gray-300">{sIdx + 1}</td>
                      <td className="p-2 font-bold text-gray-900 border-r border-gray-300">
                        {student.name}
                        {student.rollNo !== '-' && <span className="text-[10px] text-gray-400 ml-2 font-normal">(Roll: {student.rollNo})</span>}
                      </td>
                      <td className="p-2 font-medium text-gray-700 border-r border-gray-300">{student.fatherName}</td>
                      <td className="p-2 font-medium text-gray-600 border-r border-gray-300">{student.contact}</td>
                      <td className="p-2 font-black text-red-600 text-right">
                        {student.totalDue.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                  
                  {/* Class Total Footer */}
                  <tr className="bg-gray-50 border-t-2 border-gray-800 print:bg-gray-50" style={{ WebkitPrintColorAdjust: 'exact' }}>
                    <td colSpan="4" className="p-3 text-sm font-black text-gray-900 text-right uppercase">Total Due For Class {className}:</td>
                    <td className="p-3 text-sm font-black text-red-600 text-right">₹{classData.classTotalDue.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>

              {/* Signature Area for Class Teacher */}
              <div className="flex justify-between items-end mt-16 pt-8 px-4">
                <div className="text-center">
                  <div className="w-40 border-t border-gray-800 mb-2"></div>
                  <p className="text-[10px] uppercase font-bold text-gray-800">Class Teacher Sign</p>
                </div>
                <div className="text-center">
                  <div className="w-40 border-t border-gray-800 mb-2"></div>
                  <p className="text-[10px] uppercase font-bold text-gray-800">Accountant Sign</p>
                </div>
              </div>

            </div>
          );
        })}

        {/* Global Summary */}
        {queryClass === 'all' && sortedClasses.length > 1 && (
           <div 
             className="p-10 md:p-14 print:py-10 flex flex-col items-center justify-center min-h-[50vh]"
             style={{ pageBreakBefore: 'always' }} // Bulletproof break
           >
              <div className="text-center">
                <h1 className="text-3xl font-black text-gray-900 uppercase tracking-widest mb-6">School Defaulters Summary</h1>
                <div className="bg-red-50 border-2 border-red-200 p-8 rounded-2xl" style={{ WebkitPrintColorAdjust: 'exact' }}>
                   <p className="text-sm font-bold text-gray-600 uppercase tracking-widest mb-2">Total Outstanding Balance</p>
                   <p className="text-5xl font-black text-red-600">₹{grandTotalDueAllClasses.toLocaleString('en-IN')}</p>
                   <p className="text-sm text-gray-500 font-medium mt-4">Across {sortedClasses.length} Classes</p>
                </div>
              </div>
           </div>
        )}

      </div>
    </div>
  );
}