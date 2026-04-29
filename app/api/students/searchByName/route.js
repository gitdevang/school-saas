import connectToDatabase from '@/lib/mongodb';
import Student from '@/models/Student';
import Fee from '@/models/Fee';

// ===================================================================
// CUSTOM CLASS ORDER (Critical for proper sorting)
// ===================================================================
const CLASS_ORDER = [
  'Nursery', 'LKG', 'UKG',
  '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
  '11th PCM', '11th PCB', '11th Commerce', '11th Arts',
  '12th PCM', '12th PCB', '12th Commerce', '12th Arts'
];

const SECTION_ORDER = ['A', 'B', 'C', 'D', 'E']; // A is highest priority

export async function GET(req) {
  try {
    // Connect to MongoDB
    await connectToDatabase();

    // Get search query from URL params
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');
    const limit = parseInt(searchParams.get('limit') || '5');

    // Validate query
    if (!q || q.trim().length === 0) {
      return Response.json([], { status: 200 });
    }

    // ===================================================================
    // PERFORMANCE OPTIMIZATION: Fetch all students + fees in 2 queries
    // instead of N+1 (fetch students, then query fees for each student)
    // ===================================================================

    const escapeRegex = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const safeQuery = escapeRegex(q.trim());
    
    // Query 1: Find matching students
    const students = await Student.find({
      $or: [
        { fullName: { $regex: safeQuery, $options: 'i' } },
        { primaryContact: { $regex: safeQuery, $options: 'i' } }
      ],
      isActive: true
    }).select('_id srNumber fullName currentClass section primaryContact').lean();

    if (students.length === 0) {
      return Response.json([], { status: 200 });
    }

    // Get all student IDs
    const studentIds = students.map(s => s._id);

    // Query 2: Fetch ALL fees for these students in a SINGLE query (vs N queries)
    // This is critical for performance - reduces from O(n) queries to O(1)
    const allFees = await Fee.find({
      student: { $in: studentIds },
      status: { $in: ['Pending', 'Partial'] }
    }).select('student totalAmount lateFeeApplied discount payments').lean();

    // Create a map for O(1) lookup instead of filtering multiple times
    const feesByStudentId = {};
    allFees.forEach(fee => {
      const studentIdStr = fee.student.toString();
      if (!feesByStudentId[studentIdStr]) {
        feesByStudentId[studentIdStr] = [];
      }
      feesByStudentId[studentIdStr].push(fee);
    });

    // ===================================================================
    // Calculate dues synchronously (no async needed - data is already fetched)
    // ===================================================================
    const studentsWithDues = students.map(student => {
      const studentIdStr = student._id.toString();
      const fees = feesByStudentId[studentIdStr] || [];

      let totalDue = 0;
      fees.forEach(fee => {
        const totalPaid = (fee.payments || []).reduce((sum, p) => sum + p.paidAmount, 0);
        const amountWithLate = fee.totalAmount + (fee.lateFeeApplied || 0) - (fee.discount || 0);
        totalDue += Math.max(0, amountWithLate - totalPaid);
      });

      return {
        id: studentIdStr,
        srNo: student.srNumber,
        name: student.fullName,
        class: student.currentClass,
        section: student.section || 'A',
        due: totalDue,
        phone: student.primaryContact || "N/A"
      };
    });

    // ===================================================================
    // SORTING: Name Prefix Match -> Class Order -> Section -> Alphabetical
    // ===================================================================
    const lowerQuery = q.toLowerCase();
    
    const sortedStudents = studentsWithDues.sort((a, b) => {
      // Priority 1: Name starts exactly with the typed query (e.g., "Aa" -> Aarav)
      const aStartsWith = a.name.toLowerCase().startsWith(lowerQuery) ? 0 : 1;
      const bStartsWith = b.name.toLowerCase().startsWith(lowerQuery) ? 0 : 1;
      
      if (aStartsWith !== bStartsWith) {
        return aStartsWith - bStartsWith; // 0 (true) comes before 1 (false)
      }

      // Priority 2: Custom Class Order (Nursery to 12th)
      const classIndexA = CLASS_ORDER.indexOf(a.class);
      const classIndexB = CLASS_ORDER.indexOf(b.class);
      const classOrderA = classIndexA === -1 ? CLASS_ORDER.length : classIndexA;
      const classOrderB = classIndexB === -1 ? CLASS_ORDER.length : classIndexB;
      
      if (classOrderA !== classOrderB) {
        return classOrderA - classOrderB;
      }

      // Priority 3: Section Order (A comes before B, etc.)
      const sectionIndexA = SECTION_ORDER.indexOf(a.section);
      const sectionIndexB = SECTION_ORDER.indexOf(b.section);
      const sectionOrderA = sectionIndexA === -1 ? SECTION_ORDER.length : sectionIndexA;
      const sectionOrderB = sectionIndexB === -1 ? SECTION_ORDER.length : sectionIndexB;
      
      if (sectionOrderA !== sectionOrderB) {
        return sectionOrderA - sectionOrderB;
      }

      // Priority 4: Alphabetical order by name
      return a.name.localeCompare(b.name);
    }).slice(0, limit);

    // Return results without section field (not needed in frontend)
    const results = sortedStudents.map(({ section, ...rest }) => rest);

    return Response.json(results, { 
      status: 200,
      headers: { 'Cache-Control': 'private, max-age=60' } // 60s cache to reduce API calls
    });
  } catch (error) {
    console.error('Student search error:', error);
    return Response.json(
      { error: 'Failed to search students' },
      { status: 500 }
    );
  }
}
