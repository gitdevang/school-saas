"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User, GraduationCap, Phone, Save, AlertCircle, ArrowLeft, Users, BookOpen } from "lucide-react";
import Link from "next/link";

export default function AdmitStudentPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Form State mapped exactly to your Mongoose Schema
  const [formData, setFormData] = useState({
    srNumber: "",
    rollNo: "",
    fullName: "",
    dob: "",
    gender: "Male",
    bloodGroup: "",
    category: "General",
    currentClass: "",
    section: "A",
    admissionDate: new Date().toISOString().split('T')[0], // Today's date as default (YYYY-MM-DD)
    isRTE: false,
    fatherName: "",
    motherName: "",
    primaryContact: "",
    secondaryContact: "",
    address: "",
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Sending data to match the exact schema you provided
        body: JSON.stringify({
          ...formData,
          rollNo: formData.rollNo ? Number(formData.rollNo) : null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to admit student.");
      }

      setSuccess(true);
      // Optional: Thodi der baad us naye bacche ki profile par redirect kar do
      setTimeout(() => {
        router.push(`/students/${data.studentId}`);
      }, 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Naya session hai, standard classes ki list de dete hain dropdown ke liye
  const classesList = [
    "Nursery", "LKG", "UKG", "1st", "2nd", "3rd", "4th", "5th", 
    "6th", "7th", "8th", "9th", "10th", 
    "11th PCM", "11th PCB", "11th Commerce", "11th Arts",
    "12th PCM", "12th PCB", "12th Commerce", "12th Arts"
  ];

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Admit New Student</h1>
          <p className="text-sm text-gray-500 font-medium mt-1">Register a new student into the school system.</p>
        </div>
        <Link href="/students/list" className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-gray-900 transition-colors">
          <ArrowLeft size={16} /> Back to List
        </Link>
      </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6 flex items-center gap-3">
            <AlertCircle size={20} />
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}

      {success ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-10 text-center flex flex-col items-center">
           <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
             <Save size={32} />
           </div>
           <h2 className="text-2xl font-black text-emerald-800 mb-2">Admission Successful!</h2>
           <p className="text-emerald-600 font-medium mb-6">The student record has been securely saved to the database.</p>
           <p className="text-sm font-bold text-emerald-700 animate-pulse">Redirecting to student profile...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* SECTION 1: Academic Details */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm">
          <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-gray-100 pb-2">
            <BookOpen size={16} /> Academic Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Admission / SR No. <span className="text-red-500">*</span></label>
              <input type="text" name="srNumber" value={formData.srNumber} onChange={handleChange} required placeholder="e.g. 1045" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900" />
            </div>
            {/* NEW FIELD: Admission Date */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Admission Date <span className="text-red-500">*</span></label>
              <input type="date" name="admissionDate" value={formData.admissionDate} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Class <span className="text-red-500">*</span></label>
              <select name="currentClass" value={formData.currentClass} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900 bg-white">
                <option value="" disabled>Select Class</option>
                {/* DYNAMIC MAPPING ADDED */}
                {classesList.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Section</label>
              <input type="text" name="section" value={formData.section} onChange={handleChange} placeholder="A" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900 uppercase" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Roll Number</label>
              <input type="number" name="rollNo" value={formData.rollNo} onChange={handleChange} placeholder="Optional" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900" />
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input type="checkbox" name="isRTE" checked={formData.isRTE} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              <div>
                <span className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">RTE Quota Admission</span>
                <p className="text-xs text-gray-500 font-medium">Student is exempted from regular tuition fees under the Right to Education Act.</p>
              </div>
            </label>
          </div>
        </div>

        {/* SECTION 2: Personal Details */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm">
          <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-gray-100 pb-2">
            <User size={16} /> Personal Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Full Name <span className="text-red-500">*</span></label>
              <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required placeholder="Student's Legal Name" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900" />
            </div>
            <div>
              {/* UPDATED NAME: dateOfBirth -> dob (to match schema) */}
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Date of Birth <span className="text-red-500">*</span></label>
              <input type="date" name="dob" value={formData.dob} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Gender <span className="text-red-500">*</span></label>
              <select name="gender" value={formData.gender} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900 bg-white">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {/* NEW FIELD: Blood Group */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Blood Group</label>
              <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900 bg-white">
                <option value="">Unknown</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
            {/* NEW FIELD: Category */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Category</label>
              <select name="category" value={formData.category} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900 bg-white">
                <option value="General">General</option>
                <option value="OBC">OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* SECTION 3: Guardian Details */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm">
          <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-gray-100 pb-2">
            <Users size={16} /> Guardian & Contact Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Father's Name <span className="text-red-500">*</span></label>
              <input type="text" name="fatherName" value={formData.fatherName} onChange={handleChange} required placeholder="Full Name" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Mother's Name <span className="text-red-500">*</span></label>
              <input type="text" name="motherName" value={formData.motherName} onChange={handleChange} required placeholder="Full Name" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900" />
            </div>
          </div>
          
          {/* UPDATED GRID to fit Secondary Contact perfectly */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Primary Contact (WhatsApp) <span className="text-red-500">*</span></label>
              <input type="tel" name="primaryContact" value={formData.primaryContact} onChange={handleChange} required placeholder="10-digit mobile" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900" />
            </div>
            {/* NEW FIELD: Secondary Contact */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Secondary Contact</label>
              <input type="tel" name="secondaryContact" value={formData.secondaryContact} onChange={handleChange} placeholder="Emergency number" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">Residential Address <span className="text-red-500">*</span></label>
              <input type="text" name="address" value={formData.address} onChange={handleChange} required placeholder="House No, Street, Landmark, City" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900" />
            </div>
          </div>
        </div>

        {/* Footer Action Area */}
        <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-200">
          <Link 
            href="/students/list"
            className="px-6 py-2.5 text-gray-600 font-bold hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </Link>
          <button 
            type="submit" 
            disabled={isLoading || success}
            className={`flex items-center gap-2 px-8 py-2.5 rounded-lg text-white font-bold transition-all shadow-md ${
              isLoading || success ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg hover:-translate-y-0.5'
            }`}
          >
            {isLoading ? "Admitting..." : success ? "Done!" : <><Save size={18} /> Admit Student</>}
          </button>
        </div>

      </form>
      )}
    </div>
  );
}