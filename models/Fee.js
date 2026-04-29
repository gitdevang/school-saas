// models/Fee.js
import mongoose from 'mongoose';

const paymentReceiptSchema = new mongoose.Schema({
  receiptNumber: { type: String, required: true },
  paidAmount: { type: Number, required: true },
  paymentMode: { type: String, enum: ['Cash', 'UPI', 'Bank'], required: true },
  date: { type: Date, default: Date.now }
}, { _id: false });

const feeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    academicYear: { type: String, required: true }, 
    
    feeCycle: { type: String, enum: ['Quarter-1', 'Quarter-2', 'Quarter-3', 'Quarter-4', 'Admission'], required: true },
    dueDate: { type: Date, required: true },
    
    // Financials
    totalAmount: { type: Number, required: true },
    lateFeeApplied: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    
    // Auto-calculated dynamically in frontend/backend, but good for quick queries
    status: { type: String, enum: ['Paid', 'Partial', 'Pending'], default: 'Pending' },
    
    // Partial payments store karne ke liye
    payments: [paymentReceiptSchema],
    
    remarks: { type: String }
  },
  { timestamps: true }
);
export default mongoose.models.Fee || mongoose.model('Fee', feeSchema);