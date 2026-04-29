// models/User.js
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // Hashed
    role: { 
      type: String, 
      required: true, 
      enum: ['super_admin', 'admin', 'teacher', 'staff'] 
    },
    designation: { type: String }, // e.g., "TGT Science", "PGT Maths", "PTI"
    
    // Updated: Now explicitly holds class and section
    classTeacher: { type: String }, // e.g., "10th-A" (Only for class teachers)
    
    // Updated: Array of objects to track WHICH subject they teach in WHICH class
    managedClasses: [{
      className: { type: String, required: true },
      section: { type: String, required: true },
      subject: { type: String, required: true } // e.g., "Mathematics", "Hindi"
    }]
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model('User', userSchema);