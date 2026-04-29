import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    content: { type: String, required: true },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    // Audience Targeting
    targetAudience: { 
      type: String, 
      enum: ['All', 'Specific Classes', 'Teachers Only'], 
      default: 'All' 
    },
    targetClasses: [{ type: String }], // e.g., ["10th", "11th PCM"]
    
    // Visuals
    isUrgent: { type: Boolean, default: false }, // Agar true hai toh red banner aayega
    attachmentUrl: { type: String } // Optional PDF ya Image ke liye
  },
  { timestamps: true }
);

export default mongoose.models.Notice || mongoose.model('Notice', noticeSchema);