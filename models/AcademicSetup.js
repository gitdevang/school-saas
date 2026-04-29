// models/AcademicSetup.js
import mongoose from 'mongoose';

const academicSetupSchema = new mongoose.Schema({
  className: { type: String, required: true, unique: true },
  subjects: [{ type: String, required: true }], // e.g., ["Hindi", "English", "Maths"]
  monthlyTuitionFee: { type: Number, required: true }
}, { timestamps: true });

export default mongoose.models.AcademicSetup || mongoose.model('AcademicSetup', academicSetupSchema);