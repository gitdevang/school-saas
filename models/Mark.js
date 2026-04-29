// models/Mark.js
import mongoose from 'mongoose';

const subjectScoreSchema = new mongoose.Schema({
  subjectName: { type: String, required: true }, 
  
  subjectCategory: { type: String, enum: ['Scholastic', 'Co-Scholastic'], default: 'Scholastic' },

  // 1. Numerical Marks (For FA1, Half-Yearly, 9th-12th Core Subjects)
  theoryMarks: { type: Number },      // Written exam
  practicalMarks: { type: Number },   // For 11th/12th PCM/PCB
  sessionalMarks: { type: Number },   // School internals (Shatrank) for board forms
  maxMarks: { type: Number },         // Total possible marks

  // 2. Grades (For 5th, 8th Boards, and Co-Scholastic subjects)
  grade: { type: String },            // e.g., "A+", "C"

  status: { type: String, enum: ['Pass', 'Fail', 'Grace', 'N/A'], default: 'N/A' }
}, { _id: false });

const markSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    academicYear: { type: String, required: true },

    examType: { type: String, enum: ['FA', 'SA', 'Half-Yearly', 'Yearly', 'Pre-Board', 'Board-Sessional'], required: true },
    examTitle: { type: String, required: true }, // e.g., "FA-1", "12th Board Sessionals"

    // Sub-document array jisme saare subjects honge
    subjects: [subjectScoreSchema],

    // Auto-calculated logic jo Next.js backend handle karega
    overallGrade: { type: String },
    totalPercentage: { type: Number },
    finalStatus: { type: String, enum: ['Pass', 'Fail', 'Promoted', 'Supplementary', 'N/A'], default: 'N/A' },
    isLocked: { type: Boolean, default: false }, // True hote hi marks edit nahi honge aur app/portal par baccho ko dikhne lagenge
    remarks: { type: String }
  },
  { timestamps: true }
);

// Optimize query for student's specific exam
markSchema.index({ student: 1, examTitle: 1, academicYear: 1 }, { unique: true });

export default mongoose.models.Mark || mongoose.model('Mark', markSchema);