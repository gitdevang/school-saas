"use client";

import { useState } from "react";
import { ChevronDown, HeartPulse, Trophy, AlertCircle, BarChart2, TrendingUp, BarChart3 } from "lucide-react";

export default function PerformanceClient() {
    // Dummy Data (Baad mein API se aayega)
    const [selectedClass, setSelectedClass] = useState("10th-A Science");

    // Metric C Data
    const healthData = { safe: 25, average: 10, needsHelp: 5, total: 40 };
    const safePercent = (healthData.safe / healthData.total) * 100;
    const avgPercent = (healthData.average / healthData.total) * 100;
    const helpPercent = (healthData.needsHelp / healthData.total) * 100;

    // Metric A Data
    const impactData = { classAvg: 62, subjectAvg: 70 };
    const difference = impactData.subjectAvg - impactData.classAvg;
    const isPositive = difference > 0;

    // Metric B Data (Recent Trend) - Auto Pilot mode
    const trendData = [
        { exam: "FA-1", score: 65 },
        { exam: "FA-2", score: 68 },
        { exam: "Half-Yearly", score: 72 } // Latest
    ];

    const latestExam = trendData[trendData.length - 1];
    const previousExam = trendData[trendData.length - 2];
    const growthDelta = latestExam.score - previousExam.score;
    const isGrowing = growthDelta >= 0;

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans selection:bg-blue-100">

            {/* ========================================= */}
            {/* 1. THE PREMIUM HEADER */}
            {/* ========================================= */}
            <div className="bg-white px-5 pt-8 pb-6 border-b border-gray-100 sticky top-0 z-20 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)]">
                <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-5 mb-4">
                    <BarChart3 size={26} className="text-blue-600" /> My Performance
                </h1>

                {/* Chunky Class Selector */}
                <button className="w-full bg-gray-50 border-2 border-gray-100 p-4 rounded-2xl flex items-center justify-between active:scale-[0.98] transition-transform">
                    <div className="flex flex-col items-start">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Analyzing Data For</span>
                        <span className="text-lg font-black text-gray-800">{selectedClass}</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-200">
                        <ChevronDown size={20} className="text-gray-500" />
                    </div>
                </button>
            </div>

            <div className="p-5 w-full max-w-3xl mx-auto space-y-6 mt-2">

                {/* ========================================= */}
                {/* METRIC C: CLASS HEALTH (The Reality Check) */}
                {/* ========================================= */}
                <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-rose-50 p-2.5 rounded-2xl">
                            <HeartPulse size={24} className="text-rose-500" />
                        </div>
                        <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Class Health</h2>
                    </div>

                    {/* The Chunky Traffic Light Bar */}
                    <div className="w-full h-6 bg-gray-100 rounded-full mb-8 flex overflow-hidden shadow-inner">
                        <div className="bg-emerald-500 h-full transition-all duration-1000" style={{ width: `${safePercent}%` }}></div>
                        <div className="bg-amber-400 h-full transition-all duration-1000" style={{ width: `${avgPercent}%` }}></div>
                        <div className="bg-rose-500 h-full transition-all duration-1000" style={{ width: `${helpPercent}%` }}></div>
                    </div>

                    {/* Simple Text Breakdown */}
                    <div className="grid grid-cols-3 gap-2 mb-8">
                        <div className="flex flex-col">
                            <span className="text-2xl font-black text-emerald-600">{healthData.safe}</span>
                            <span className="text-sm font-bold text-gray-800 mt-1">Safe</span>
                            <span className="text-[11px] font-bold text-gray-400">&gt; 60%</span>
                        </div>
                        <div className="flex flex-col border-l border-gray-100 pl-4">
                            <span className="text-2xl font-black text-amber-500">{healthData.average}</span>
                            <span className="text-sm font-bold text-gray-800 mt-1">Average</span>
                            <span className="text-[11px] font-bold text-gray-400">40% - 59%</span>
                        </div>
                        <div className="flex flex-col border-l border-gray-100 pl-4">
                            <span className="text-2xl font-black text-rose-600">{healthData.needsHelp}</span>
                            <span className="text-sm font-bold text-gray-800 mt-1">Need Help</span>
                            <span className="text-[11px] font-bold text-gray-400">&lt; 40%</span>
                        </div>
                    </div>

                    {/* The Action Button */}
                    <button className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-sm p-4 rounded-2xl transition-colors flex items-center justify-center gap-2">
                        View {healthData.needsHelp} students who need help
                    </button>
                </section>

                {/* ========================================= */}
                {/* METRIC A: YOUR IMPACT (The Motivation)    */}
                {/* ========================================= */}
                <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-blue-50 p-2.5 rounded-2xl">
                            <Trophy size={24} className="text-blue-600" />
                        </div>
                        <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Your Impact</h2>
                    </div>

                    {/* Two Big Comparison Boxes */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-gray-50 border border-gray-100 rounded-3xl p-5 flex flex-col items-center justify-center text-center">
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Class Overall</span>
                            <span className="text-4xl font-black text-gray-800">{impactData.classAvg}%</span>
                        </div>
                        <div className="bg-blue-50 border border-blue-100 rounded-3xl p-5 flex flex-col items-center justify-center text-center shadow-inner">
                            <span className="text-xs font-bold text-blue-500 uppercase tracking-widest mb-2">Science</span>
                            <span className="text-4xl font-black text-blue-700">{impactData.subjectAvg}%</span>
                        </div>
                    </div>

                    {/* Dynamic Story Text (Zero Cognitive Load) */}
                    <div className={`p-5 rounded-2xl border flex gap-3 ${isPositive ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
                        <div className="shrink-0 mt-0.5">
                            {isPositive ? <Trophy size={24} className="text-emerald-500" /> : <AlertCircle size={24} className="text-amber-500" />}
                        </div>
                        <p className={`text-sm font-bold leading-relaxed ${isPositive ? 'text-emerald-800' : 'text-amber-800'}`}>
                            {isPositive
                                ? `Great Job! Your students are scoring ${difference}% higher in Science compared to their other subjects.`
                                : `Focus Area: The class is finding Science slightly tougher than other subjects right now.`}
                        </p>
                    </div>
                </section>

                {/* ========================================= */}
                {/* METRIC B: GROWTH TRACKER (The Journey)    */}
                {/* ========================================= */}
                <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="bg-purple-50 p-2.5 rounded-2xl">
                            <TrendingUp size={24} className="text-purple-600" />
                        </div>
                        <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Growth Tracker</h2>
                    </div>

                    {/* The Visual Milestone Track (No complex graphs!) */}
                    <div className="relative flex items-center justify-between px-2 mb-10 mt-4">

                        {/* The Connecting Path (Background Line) */}
                        <div className="absolute left-6 right-6 h-1.5 bg-gray-100 top-6 -translate-y-1/2 z-0 rounded-full"></div>

                        {/* The Data Nodes */}
                        {trendData.map((item, index) => {
                            const isLast = index === trendData.length - 1;
                            return (
                                <div key={index} className="relative z-10 flex flex-col items-center gap-3">
                                    {/* Score Bubble */}
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg transition-all ${isLast
                                            ? 'bg-purple-600 border-2 border-purple-600 text-white shadow-[0_8px_20px_-6px_rgba(147,51,234,0.5)] scale-110'
                                            : 'bg-white border-2 border-gray-200 text-gray-400'
                                        }`}>
                                        {item.score}%
                                    </div>
                                    {/* Exam Name */}
                                    <span className={`text-[10px] font-extrabold uppercase tracking-widest ${isLast ? 'text-purple-700' : 'text-gray-400'
                                        }`}>
                                        {item.exam}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    {/* Dynamic Story Text (Auto-Pilot Analysis) */}
                    <div className={`p-5 rounded-2xl border flex items-start gap-3 ${isGrowing ? 'bg-purple-50 border-purple-100' : 'bg-rose-50 border-rose-100'
                        }`}>
                        <div className={`shrink-0 mt-0.5 bg-white p-1.5 rounded-xl shadow-sm ${isGrowing ? 'text-purple-500' : 'text-rose-500'
                            }`}>
                            <TrendingUp size={20} className={!isGrowing ? 'rotate-180' : ''} />
                        </div>
                        <div className="flex-1">
                            <h3 className={`text-sm font-black mb-1 ${isGrowing ? 'text-purple-900' : 'text-rose-900'
                                }`}>
                                {isGrowing ? 'Consistent Growth!' : 'Needs Attention!'}
                            </h3>
                            <p className={`text-xs font-bold leading-relaxed ${isGrowing ? 'text-purple-700' : 'text-rose-700'
                                }`}>
                                {isGrowing
                                    ? `The class average has improved by ${growthDelta}% since ${previousExam.exam}. The trend is going up!`
                                    : `The class average dropped by ${Math.abs(growthDelta)}% since ${previousExam.exam}. Time for a quick revision.`}
                            </p>
                        </div>
                    </div>
                </section>

            </div>
        </div>
    );
}