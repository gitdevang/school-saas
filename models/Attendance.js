// models/Attendance.js
import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    currentClass: { type: String, required: true }, // e.g., "10th"
    section: { type: String, required: true }, // e.g., "A"
    
    absentees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }], // Sirf inki list
    onLeave: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }], // Sirf inki list
    
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // Teacher ki ID
  },
  { timestamps: true }
);

// Prevent duplicate attendance for the same class on the same day
attendanceSchema.index({ date: 1, currentClass: 1, section: 1 }, { unique: true });

export default mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);