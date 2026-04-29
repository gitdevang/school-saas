// models/Student.js
import mongoose from 'mongoose';

const promotionHistorySchema = new mongoose.Schema({
  academicYear: { type: String, required: true }, // e.g., "2023-24"
  fromClass: { type: String, required: true },
  status: { type: String, enum: ['Promoted', 'Retained', 'Passed Out'], required: true },
  percentage: { type: Number } // Optional
}, { _id: false });

const studentSchema = new mongoose.Schema(
  {
    // Identifiers
    srNumber: { type: String, required: true, unique: true }, // Admission No. (e.g., 2024-015)
    rollNo: { type: Number },
    
    // Personal Info
    fullName: { type: String, required: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    bloodGroup: { type: String }, // Emergency ke time bahut kaam aata hai
    category: { type: String, enum: ['General', 'OBC', 'SC', 'ST', 'Other'] }, // Govt reporting ke liye
    
    // Academic Info
    currentClass: { type: String, required: true },
    section: { type: String, default: 'A' },
    admissionDate: { type: Date, required: true },
    isRTE: { type: Boolean, default: false }, // Right to Education (25% free quota baccho ke liye)
    
    // Family & Contact
    fatherName: { type: String, required: true },
    motherName: { type: String, required: true },
    primaryContact: { type: String, required: true }, // WhatsApp number
    secondaryContact: { type: String }, // Emergency number
    address: { type: String, required: true },
    
    // System Status
    isActive: { type: Boolean, default: true }, // Soft delete (TC nikalne par false hoga)
    photoUrl: { type: String, default: "" }, // Cloudinary link
    
    // History
    promotionHistory: [promotionHistorySchema]
  },
  { timestamps: true }
);

// Search optimize karne ke liye indexes
studentSchema.index({ currentClass: 1, section: 1 });
studentSchema.index({ fullName: 'text' });

export default mongoose.models.Student || mongoose.model('Student', studentSchema);