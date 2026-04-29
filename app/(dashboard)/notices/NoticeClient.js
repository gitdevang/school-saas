"use client";

import { useState, useEffect } from "react";
import { Megaphone, Image as ImageIcon, Paperclip, MoreHorizontal, Clock, AlertTriangle, FileText, Send, Edit2, Trash2, Loader2 } from "lucide-react";

export default function NoticesClient({ userId, userRole, userName, managedClasses = [] }) {
    const [notices, setNotices] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [isUrgent, setIsUrgent] = useState(false);
    const [selectedTargets, setSelectedTargets] = useState([]);
    const [targetAudience, setTargetAudience] = useState(userRole === 'admin' ? 'All' : 'Specific Classes');

    // Admin Override
    if (userRole === "admin") {
        managedClasses = [
            'Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
            '11th PCM', '11th PCB', '11th Commerce', '11th Arts',
            '12th PCM', '12th PCB', '12th Commerce', '12th Arts'
        ];
    }

    const toggleClass = (className) => {
        setSelectedTargets(prev =>
            prev.includes(className)
                ? prev.filter(c => c !== className)
                : [...prev, className]
        );
    };

    const [isPosting, setIsPosting] = useState(false);

    // Naya State Modal ke liye
    const [editingNotice, setEditingNotice] = useState(null);
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (userId && userRole) {
            fetchNotices();
        }
    }, [userId, userRole]);

    const fetchNotices = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/notices?userId=${userId}&userRole=${userRole}`);
            if (!res.ok) throw new Error("Failed to fetch");
            const data = await res.json();
            setNotices(data);
        } catch (error) {
            console.error("Error fetching notices:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // ==========================================
    // TRUE OPTIMISTIC POST (Zero-Lag Composer)
    // ==========================================
    const handlePostNotice = async () => {
        if (!title.trim() || !content.trim()) {
            alert("Please enter both title and content!");
            return;
        }
        if (userRole === 'teacher' && selectedTargets.length === 0) {
            alert("Please select at least one target class for this notice.");
            return;
        }

        setIsPosting(true);

        // 1. Capture payload data
        const payloadTitle = title;
        const payloadContent = content;
        const payloadUrgent = isUrgent;
        const payloadTargetAudience = userRole === 'teacher' ? 'Specific Classes' : targetAudience;
        const payloadTargetClasses = selectedTargets;

        // 2. Create Temporary Fake Notice for UI
        const tempId = `temp-${Date.now()}`;
        const optimisticNotice = {
            _id: tempId,
            title: payloadTitle,
            content: payloadContent,
            isUrgent: payloadUrgent,
            targetAudience: payloadTargetAudience,
            targetClasses: payloadTargetClasses,
            createdAt: new Date().toISOString(),
            postedBy: {
                _id: userId,
                fullName: userName,
                role: userRole
            }
        };

        // 3. Backup for Rollback
        const previousNotices = [...notices];

        // 4. INSTANT UI UPDATE (No Spinner Wait)
        setNotices(prev => [optimisticNotice, ...prev]);

        // 5. CLEAR INPUTS INSTANTLY
        setTitle("");
        setContent("");
        setIsUrgent(false);
        if (userRole !== 'admin') setSelectedTargets([]);

        try {
            // 6. Background API Call
            const payload = {
                userId,
                userRole,
                title: payloadTitle,
                content: payloadContent,
                isUrgent: payloadUrgent,
                targetAudience: payloadTargetAudience,
                targetClasses: payloadTargetClasses
            };

            const res = await fetch("/api/notices", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to post");
            const data = await res.json();

            // 7. Silent Swap (Replace tempId with actual DB _id)
            setNotices(prev => prev.map(n => {
                if (n._id === tempId) {
                    return {
                        ...data.notice, // Backend ka asli _id aur data le lo
                        postedBy: n.postedBy // Lekin postedBy apna optimistic wala hi rakho!
                    };
                }
                return n;
            }));

        } catch (error) {
            // 8. Rollback if API fails
            setNotices(previousNotices);
            setTitle(payloadTitle); // Restore text so they don't lose it
            setContent(payloadContent);
            alert("Network error: " + error.message);
        } finally {
            setIsPosting(false);
        }
    };

    // ==========================================
    // TRUE OPTIMISTIC EDIT (The Magic Save)
    // ==========================================
    const handleUpdateNotice = async () => {
        if (!editingNotice.title.trim() || !editingNotice.content.trim()) {
            alert("Title and content cannot be empty.");
            return;
        }

        setIsUpdating(true);
        const backupNotices = [...notices];

        // 1. Instant UI Update (Optimistic)
        setNotices(prev => prev.map(n =>
            n._id === editingNotice._id ? { ...n, ...editingNotice } : n
        ));

        // 2. Close Modal instantly for that zero-lag feel
        const updatedNoticeData = { ...editingNotice };
        setEditingNotice(null);
        setIsUpdating(false);

        try {
            // 3. Background API Call (PUT)
            const payload = {
                userId,
                userRole,
                title: updatedNoticeData.title,
                content: updatedNoticeData.content,
                isUrgent: updatedNoticeData.isUrgent,
                targetClasses: updatedNoticeData.targetClasses
            };

            const res = await fetch(`/api/notices/${updatedNoticeData._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to update");

        } catch (error) {
            // 4. Rollback on failure
            setNotices(backupNotices);
            alert("Network error: Could not save changes. Reverting...");
        }
    };

    useEffect(() => {
        console.log(notices)
    }, [notices]);

    // ==========================================
    // TRUE OPTIMISTIC DELETE
    // ==========================================
    const handleDelete = async (noticeId) => {
        const confirmDelete = confirm("Are you sure you want to delete this notice?");
        if (!confirmDelete) return;

        // 1. Backup state
        const previousNotices = [...notices];

        // 2. Instant Remove from UI
        setNotices(prev => prev.filter(n => n._id !== noticeId));

        try {
            // 3. Background API Call
            const res = await fetch(`/api/notices/${noticeId}?userId=${userId}&userRole=${userRole}`, {
                method: "DELETE"
            });
            if (!res.ok) throw new Error("Failed to delete");
            // Success: Do nothing, UI is already updated!
        } catch (error) {
            // 4. Rollback if fails
            setNotices(previousNotices);
            alert("Network error: Could not delete the notice. It has been restored.");
        }
    };


    // ==========================================

    // TIME AGO CALCULATOR (e.g., "10 mins ago")

    // ==========================================

    const timeAgo = (dateString) => {

        const seconds = Math.floor((new Date() - new Date(dateString)) / 1000);

        let interval = Math.floor(seconds / 31536000);

        if (interval >= 1) return interval + " yr" + (interval > 1 ? "s" : "") + " ago";

        interval = Math.floor(seconds / 2592000);

        if (interval >= 1) return interval + " mo" + (interval > 1 ? "s" : "") + " ago";

        interval = Math.floor(seconds / 86400);

        if (interval >= 1) return interval + " day" + (interval > 1 ? "s" : "") + " ago";

        interval = Math.floor(seconds / 3600);

        if (interval >= 1) return interval + " hr" + (interval > 1 ? "s" : "") + " ago";

        interval = Math.floor(seconds / 60);

        if (interval >= 1) return interval + " min" + (interval > 1 ? "s" : "") + " ago";

        return "Just now";

    };



    const userAvatar = userName ? userName.charAt(0).toUpperCase() : "U";

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans selection:bg-blue-100">

            {/* 1. PREMIUM HEADER */}
            <div className="bg-white px-5 pt-8 pb-4 border-b border-gray-100 sticky top-0 z-20 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)]">
                <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                    Notice Board <Megaphone size={26} className="text-blue-600 fill-blue-100" />
                </h1>
            </div>

            <div className="p-4 w-full max-w-3xl mx-auto space-y-6 mt-2">

                {/* 2. THE COMPOSER (Social Media Style) */}
                <section className="bg-white p-1 rounded-[2rem] shadow-sm border border-gray-200 transition-all focus-within:shadow-md focus-within:border-blue-300">
                    <div className="p-5">
                        <div className="flex gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 rounded-full flex items-center justify-center font-black text-xl border-2 border-white shadow-sm shrink-0">
                                {userAvatar}
                            </div>

                            <div className="flex-1 pt-1">
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Notice Title..."
                                    className="w-full text-lg font-black text-gray-900 placeholder-gray-400 outline-none mb-2 bg-transparent"
                                />
                                <textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Share an announcement with your classes..."
                                    rows={2}
                                    className="w-full text-sm font-medium text-gray-700 placeholder-gray-400 outline-none resize-none bg-transparent"
                                ></textarea>
                            </div>
                        </div>
                    </div>

                    {/* Action Bar */}
                    <div className="bg-gray-50/50 px-5 py-4 border-t border-gray-100 rounded-b-[2rem]">

                        {/* AUDIENCE / TARGET SELECTION AREA */}
                        <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
                            <span className="text-xs font-black text-gray-400 uppercase tracking-wider shrink-0">Send To:</span>

                            {/* Principal's Audience Dropdown */}
                            {userRole === 'admin' && (
                                <select
                                    value={targetAudience}
                                    onChange={(e) => {
                                        setTargetAudience(e.target.value);
                                        if (e.target.value !== 'Specific Classes') setSelectedTargets([]);
                                    }}
                                    className="bg-white border border-gray-200 text-sm font-bold text-gray-700 rounded-xl px-3 py-1.5 outline-none focus:border-blue-400 shadow-sm"
                                >
                                    <option value="All">Everyone (Teachers & Students)</option>
                                    <option value="Teachers Only">Teachers Only</option>
                                    <option value="Specific Classes">Specific Classes</option>
                                </select>
                            )}

                            {/* Class Chips (Shows for Teachers, or for Principal if 'Specific Classes' is selected) */}
                            {(userRole === 'teacher' || (userRole === 'admin' && targetAudience === 'Specific Classes')) && (
                                <div className="flex flex-wrap gap-2">
                                    {managedClasses.map((cls, idx) => {
                                        const className = typeof cls === 'string' ? cls.split('-')[0] : cls.className;
                                        const isSelected = selectedTargets.includes(className);

                                        return (
                                            <button
                                                key={idx}
                                                onClick={() => toggleClass(className)}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${isSelected
                                                    ? 'bg-blue-100 border-blue-200 text-blue-700 shadow-sm'
                                                    : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                                    }`}
                                            >
                                                {className}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* ACTION BUTTONS AREA */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                                <button type="button" className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors" title="Attach Image">
                                    <ImageIcon size={20} />
                                </button>
                                <button type="button" className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors" title="Attach Document">
                                    <Paperclip size={20} />
                                </button>

                                <div className="h-6 w-px bg-gray-300 mx-2"></div>

                                <button
                                    onClick={() => setIsUrgent(!isUrgent)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-colors text-xs font-bold ${isUrgent ? 'bg-rose-500 text-white shadow-sm' : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                                        }`}>
                                    <AlertTriangle size={14} /> Urgent
                                </button>
                            </div>

                            <button
                                onClick={handlePostNotice}
                                disabled={isPosting}
                                className={`px-6 py-2.5 rounded-full font-extrabold text-sm flex items-center gap-2 transition-transform shadow-sm ${isPosting ? 'bg-gray-400 text-white cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white active:scale-95'
                                    }`}>
                                {isPosting ? 'Posting...' : 'Post'} <Send size={16} />
                            </button>
                        </div>
                    </div>
                </section>

                {/* 3. THE FEED (Premium Notice Cards) */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <Loader2 size={32} className="text-blue-500 animate-spin mb-4" />
                        <p className="text-sm font-bold text-gray-500">Loading notices...</p>
                    </div>
                ) : notices.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-3xl border border-gray-100 shadow-sm">
                        <p className="text-sm font-bold text-gray-400">No notices posted yet.</p>
                    </div>
                ) : (
                    <section className="space-y-5">
                        {notices.map((notice) => {
                            // Extracting Sender Details Safely
                            const postedBy = notice.postedBy || {};
                            const senderName = postedBy.fullName || postedBy.name || "System Admin";
                            const senderAvatar = senderName.charAt(0).toUpperCase();

                            // Smart Role Formatting logic (Maths Teacher, etc.)
                            let senderRole = "Principal";
                            if (postedBy.role === 'teacher') {
                                const subject = managedClasses?.find(c => c.className === notice.targetClasses?.[0])?.subject;
                                senderRole = subject ? `${subject} Teacher` : "Teacher";
                            } else if (postedBy.role) {
                                senderRole = postedBy.role.charAt(0).toUpperCase() + postedBy.role.slice(1);
                            }

                            const isMine = postedBy._id === userId;

                            const targetDisplay = notice.targetAudience === 'Specific Classes'
                                ? notice.targetClasses.join(", ")
                                : notice.targetAudience;

                            return (
                                <div
                                    key={notice._id}
                                    className={`relative bg-white p-6 rounded-3xl shadow-sm border ${notice.isUrgent ? 'border-rose-200' : 'border-gray-100'
                                        }`}
                                >
                                    {/* URGENT GLOW EFFECT */}
                                    {notice.isUrgent && (
                                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-1 bg-rose-500 rounded-b-full shadow-[0_4px_15px_rgba(244,63,94,0.5)]"></div>
                                    )}

                                    {/* CARD HEADER */}
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex gap-3">
                                            <div className={`w-12 h-12 ${isMine ? "bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700" : "bg-linear-to-br from-pink-100 to-sky-300 text-sky-700"} rounded-full flex items-center justify-center font-black text-xl border-2 border-white shadow-sm shrink-0`}>
                                                {senderAvatar}
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-extrabold text-gray-900 leading-tight">
                                                    {senderName}
                                                </h3>
                                                <p className="text-[11px] font-bold text-gray-500 mt-0.5">
                                                    {senderRole} • <span className="text-blue-600">{targetDisplay}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                                                <Clock size={12} /> {timeAgo(notice.createdAt)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* URGENT BADGE */}
                                    {notice.isUrgent && (
                                        <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-100 text-rose-700 px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider mb-3">
                                            <AlertTriangle size={14} className="fill-rose-200" /> High Priority Alert
                                        </div>
                                    )}

                                    {/* CARD BODY */}
                                    <div>
                                        <h2 className="text-lg font-extrabold text-gray-900 mb-2 leading-snug">
                                            {notice.title}
                                        </h2>
                                        <p className="text-sm font-medium text-gray-600 leading-relaxed whitespace-pre-wrap">
                                            {notice.content}
                                        </p>
                                    </div>

                                    {/* EDIT / DELETE QUICK ACTIONS (Only for sender) */}
                                    {isMine && (
                                        <div className="mt-5 pt-4 border-t border-gray-50 flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => setEditingNotice(notice)}
                                                className="px-4 py-2 text-xs font-extrabold text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors flex items-center gap-1.5"
                                            >
                                                <Edit2 size={14} /> Edit
                                            </button>
                                            <button
                                                onClick={() => handleDelete(notice._id)}
                                                className="px-4 py-2 text-xs font-extrabold text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-1.5"
                                            >
                                                <Trash2 size={14} /> Delete
                                            </button>
                                        </div>
                                    )}

                                </div>
                            );
                        })}
                    </section>
                )}

            </div>
            {/* ========================================= */}
      {/* 4. THE EDIT MODAL (Frosted Glass Effect)    */}
      {/* ========================================= */}
      {editingNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-xl rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-extrabold text-gray-800 flex items-center gap-2">
                <Edit2 size={18} className="text-blue-600" /> Edit Notice
              </h2>
              <button 
                onClick={() => setEditingNotice(null)}
                className="text-gray-400 hover:text-rose-500 transition-colors p-1"
              >
                ✕
              </button>
            </div>

            {/* Modal Body (Inputs) */}
            {/* Modal Body (Inputs) */}
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-black text-gray-400 uppercase tracking-wider ml-1 mb-1 block">Title</label>
                <input 
                  type="text" 
                  value={editingNotice.title}
                  onChange={(e) => setEditingNotice({...editingNotice, title: e.target.value})}
                  className="w-full text-base font-bold text-gray-900 border border-gray-200 rounded-2xl px-4 py-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-all"
                />
              </div>
              
              <div>
                <label className="text-xs font-black text-gray-400 uppercase tracking-wider ml-1 mb-1 block">Content</label>
                <textarea 
                  rows={4}
                  value={editingNotice.content}
                  onChange={(e) => setEditingNotice({...editingNotice, content: e.target.value})}
                  className="w-full text-sm font-medium text-gray-700 border border-gray-200 rounded-2xl px-4 py-3 outline-none resize-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-all"
                ></textarea>
              </div>

              {/* ========================================= */}
              {/* EDIT: AUDIENCE & CLASS SELECTION          */}
              {/* ========================================= */}
              <div className="pt-2 border-t border-gray-100">
                {/* Admin Audience Dropdown */}
                {userRole === 'admin' && (
                  <div className="mb-4">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-wider ml-1 mb-2 block">Audience</label>
                    <select 
                      value={editingNotice.targetAudience}
                      onChange={(e) => {
                        const newAudience = e.target.value;
                        setEditingNotice({
                          ...editingNotice, 
                          targetAudience: newAudience,
                          // Agar 'Specific Classes' nahi hai, toh array clear kar do
                          targetClasses: newAudience !== 'Specific Classes' ? [] : editingNotice.targetClasses
                        });
                      }}
                      className="bg-white border border-gray-200 text-sm font-bold text-gray-700 rounded-xl px-3 py-2 outline-none focus:border-blue-400 shadow-sm w-full"
                    >
                      <option value="All">Everyone (Teachers & Students)</option>
                      <option value="Teachers Only">Teachers Only</option>
                      <option value="Specific Classes">Specific Classes</option>
                    </select>
                  </div>
                )}

                {/* Class Chips for Teachers OR Admin (if Specific Classes selected) */}
                {(userRole === 'teacher' || (userRole === 'admin' && editingNotice.targetAudience === 'Specific Classes')) && (
                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-wider ml-1 mb-2 block">Select Target Classes</label>
                    <div className="flex flex-wrap gap-2">
                      {managedClasses.map((cls, idx) => {
                          const className = typeof cls === 'string' ? cls.split('-')[0] : cls.className;
                          // Check against the modal's state, not the main composer's state
                          const currentClasses = editingNotice.targetClasses || [];
                          const isSelected = currentClasses.includes(className);

                          return (
                              <button
                                  key={idx}
                                  onClick={() => {
                                      // Toggle logic inside the modal state
                                      const updatedClasses = isSelected 
                                          ? currentClasses.filter(c => c !== className) 
                                          : [...currentClasses, className];
                                      setEditingNotice({...editingNotice, targetClasses: updatedClasses});
                                  }}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                                      isSelected
                                          ? 'bg-blue-100 border-blue-200 text-blue-700 shadow-sm'
                                          : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                  }`}
                              >
                                  {className}
                              </button>
                          );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Urgent Toggle Box */}
              <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                <button 
                  onClick={() => setEditingNotice({...editingNotice, isUrgent: !editingNotice.isUrgent})}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl transition-colors text-xs font-bold border ${
                    editingNotice.isUrgent ? 'bg-rose-500 border-rose-500 text-white shadow-sm' : 'bg-white border-gray-200 text-gray-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200'
                  }`}
                >
                  <AlertTriangle size={14} /> Mark as Urgent
                </button>
              </div>
            </div>

            {/* Modal Footer (Actions) */}
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
              <button 
                onClick={() => setEditingNotice(null)}
                className="px-5 py-2.5 rounded-full font-bold text-sm text-gray-600 hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleUpdateNotice}
                disabled={isUpdating}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-extrabold text-sm flex items-center gap-2 transition-transform active:scale-95 shadow-sm"
              >
                Save Changes
              </button>
            </div>
            
          </div>
        </div>
      )}
        </div>
    );
}