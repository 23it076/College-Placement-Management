import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import ScoreGauge from '../components/ScoreGauge';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
    UploadCloud, FileText, CheckCircle2, AlertCircle, Sparkles, 
    Check, Loader2, ArrowRight, RefreshCw, Star, Info
} from 'lucide-react';
import Card from '../components/Card';

const ResumeAnalyzer = () => {
    const [profile, setProfile] = useState(null);
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // Upload & Analysis Progress States
    const [uploading, setUploading] = useState(false);
    const [progressStep, setProgressStep] = useState(0); // 0: None, 1: Uploading, 2: Parsing, 3: AI Analyzing
    const [dragActive, setDragActive] = useState(false);

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                // Get student profile to see if they have uploaded a resume
                const profileRes = await api.get('/students/profile');
                setProfile(profileRes.data);

                if (profileRes.data?.resume) {
                    // Try to fetch latest analysis
                    try {
                        const analysisRes = await api.get('/resume-analysis/latest');
                        setAnalysis(analysisRes.data);
                    } catch (err) {
                        // 404 is expected if they uploaded a resume but never analyzed it
                        if (err.response?.status !== 404) {
                            console.error('Failed to fetch analysis:', err);
                        }
                    }
                }
            } catch (err) {
                toast.error('Failed to load profile data');
            } finally {
                setLoading(false);
            }
        };

        fetchInitialData();
    }, []);

    // Progress Animation Sequence for uploading + analysis
    const startProgressAnimation = () => {
        setUploading(true);
        setProgressStep(1); // Uploading
        
        setTimeout(() => {
            setProgressStep(2); // Text Extraction
        }, 1500);

        setTimeout(() => {
            setProgressStep(3); // AI Check
        }, 3000);
    };

    const handleUploadAndAnalyze = async (file) => {
        if (!file) return;
        if (file.type !== 'application/pdf') {
            toast.error('Only PDF files are allowed');
            return;
        }

        const formData = new FormData();
        formData.append('resume', file);

        startProgressAnimation();

        try {
            // Step 1: Upload resume PDF
            const uploadRes = await api.put('/students/resume', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setProfile(uploadRes.data.student);

            // Step 2: Trigger AI ATS analysis
            const analysisRes = await api.post('/resume-analysis/analyze');
            setAnalysis(analysisRes.data);
            
            toast.success('Resume uploaded and AI analysis complete!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Error occurred during upload/analysis');
        } finally {
            setUploading(false);
            setProgressStep(0);
        }
    };

    // Drag-and-drop handlers
    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleUploadAndAnalyze(e.dataTransfer.files[0]);
        }
    };

    // Trigger analysis on currently uploaded resume if not analyzed yet
    const handleAnalyzeCurrent = async () => {
        setUploading(true);
        setProgressStep(3); // AI Check directly since file is already on disk
        try {
            const analysisRes = await api.post('/resume-analysis/analyze');
            setAnalysis(analysisRes.data);
            toast.success('AI analysis successfully run on current resume!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Error analyzing resume');
        } finally {
            setUploading(false);
            setProgressStep(0);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 text-slate-100 pt-24 flex items-center justify-center">
                <Navbar />
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                    <p className="text-slate-400 font-medium">Loading AI Resume Analyzer...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 pt-24 pb-16">
            <Navbar />
            <div className="max-w-7xl mx-auto px-8 space-y-8">
                
                {/* Header Section */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent flex items-center gap-2">
                            <Sparkles className="text-indigo-400" />
                            AI Resume Insights
                        </h1>
                        <p className="text-slate-400 mt-1">Check compliance, improve scoring, and get detailed ATS improvement tips.</p>
                    </div>
                    {profile?.resume && !uploading && (
                        <div className="flex items-center gap-3">
                            <a 
                                href={`http://localhost:5000${profile.resume}`} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="px-4 py-2 text-sm font-semibold rounded-xl bg-slate-900 border border-white/5 text-slate-300 hover:bg-slate-800 transition-all flex items-center gap-2"
                            >
                                <FileText size={16} />
                                View Resume PDF
                            </a>
                            <label className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition-all flex items-center gap-2">
                                <UploadCloud size={16} />
                                Re-upload PDF
                                <input 
                                    type="file" 
                                    accept="application/pdf" 
                                    onChange={(e) => handleUploadAndAnalyze(e.target.files[0])} 
                                    className="hidden" 
                                />
                            </label>
                        </div>
                    )}
                </header>

                {/* Loading / Progress State Screen */}
                {uploading && (
                    <Card className="p-8 max-w-xl mx-auto flex flex-col items-center text-center space-y-8 bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-2xl">
                        <div className="relative flex items-center justify-center">
                            <div className="w-20 h-20 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 animate-spin"></div>
                            <Sparkles className="absolute w-8 h-8 text-indigo-400 animate-pulse" />
                        </div>
                        
                        <div className="space-y-2 w-full">
                            <h3 className="text-xl font-bold text-white">Analyzing Your Resume</h3>
                            <p className="text-sm text-slate-400">Our pipeline is processing your profile. Almost done!</p>
                        </div>

                        {/* Progress Stepper */}
                        <div className="w-full max-w-sm space-y-4 pt-4 border-t border-white/5">
                            {/* Step 1 */}
                            <div className="flex items-center gap-3">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${progressStep > 1 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                                    {progressStep > 1 ? <Check size={14} /> : '1'}
                                </div>
                                <span className={`text-sm font-medium ${progressStep === 1 ? 'text-indigo-400' : progressStep > 1 ? 'text-slate-400' : 'text-slate-600'}`}>
                                    Uploading PDF resume securely...
                                </span>
                            </div>

                            {/* Step 2 */}
                            <div className="flex items-center gap-3">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${progressStep > 2 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                                    {progressStep > 2 ? <Check size={14} /> : '2'}
                                </div>
                                <span className={`text-sm font-medium ${progressStep === 2 ? 'text-indigo-400' : progressStep > 2 ? 'text-slate-400' : 'text-slate-600'}`}>
                                    Extracting text and section markers...
                                </span>
                            </div>

                            {/* Step 3 */}
                            <div className="flex items-center gap-3">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${progressStep > 3 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                                    {progressStep > 3 ? <Check size={14} /> : '3'}
                                </div>
                                <span className={`text-sm font-medium ${progressStep === 3 ? 'text-indigo-400' : 'text-slate-600'}`}>
                                    Running AI ATS compliance analyzer...
                                </span>
                            </div>
                        </div>
                    </Card>
                )}

                {/* Dashboard Mode (When analysis exists and not uploading) */}
                {!uploading && (
                    <>
                        {/* No Resume Uploaded Yet State */}
                        {!profile?.resume && (
                            <div 
                                onDragEnter={handleDrag}
                                onDragOver={handleDrag}
                                onDragLeave={handleDrag}
                                onDrop={handleDrop}
                                className={`p-16 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center space-y-6 transition-all duration-300 ${dragActive ? 'border-indigo-500 bg-indigo-500/5 scale-[0.99]' : 'border-slate-800 hover:border-slate-700/80 bg-slate-900/10'}`}
                            >
                                <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/5 text-slate-400 shadow-xl group-hover:scale-105 transition-transform duration-300">
                                    <UploadCloud size={40} className="text-slate-400" />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-xl font-bold text-white">Upload your resume to begin</h3>
                                    <p className="text-sm text-slate-400 max-w-sm">Drag and drop your PDF resume file here, or click to choose from your documents.</p>
                                </div>
                                <label className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl cursor-pointer shadow-lg hover:shadow-indigo-500/10 transition-all flex items-center gap-2">
                                    Browse PDF File
                                    <input 
                                        type="file" 
                                        accept="application/pdf" 
                                        onChange={(e) => handleUploadAndAnalyze(e.target.files[0])} 
                                        className="hidden" 
                                    />
                                </label>
                                <p className="text-xs text-slate-600 uppercase tracking-wide">Supported format: PDF (Max size 5MB)</p>
                            </div>
                        )}

                        {/* Resume uploaded but not analyzed yet */}
                        {profile?.resume && !analysis && (
                            <Card className="p-8 max-w-xl mx-auto text-center space-y-6">
                                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20">
                                    <FileText size={32} />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-xl font-bold text-white">Your resume is uploaded</h3>
                                    <p className="text-sm text-slate-400">Generate structured feedback on formatting, keyword strengths, and compliance checks.</p>
                                </div>
                                <button 
                                    onClick={handleAnalyzeCurrent}
                                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2 mx-auto"
                                >
                                    <Sparkles size={18} />
                                    Run AI ATS Review
                                </button>
                            </Card>
                        )}

                        {/* Main Analysis Visual Dashboard */}
                        {profile?.resume && analysis && (
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                
                                {/* Left Side: Score Gauges Column */}
                                <div className="space-y-8 lg:col-span-1">
                                    <Card className="p-6 bg-slate-900/30 backdrop-blur-xl border border-white/5 flex flex-col items-center">
                                        <h3 className="text-lg font-bold text-white self-start mb-4">ATS Overall Score</h3>
                                        <ScoreGauge score={analysis.overallScore} label="" size={180} strokeWidth={12} />
                                        <div className="w-full h-[1px] bg-white/5 my-6"></div>
                                        
                                        {/* Sub-scores */}
                                        <div className="grid grid-cols-2 gap-4 w-full">
                                            <div className="flex flex-col items-center p-3 rounded-xl bg-slate-900/50 border border-white/5">
                                                <span className="text-xs text-slate-500 font-semibold uppercase">Formatting</span>
                                                <span className={`text-xl font-extrabold mt-1 ${analysis.formattingScore >= 75 ? 'text-emerald-400' : analysis.formattingScore >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                                                    {analysis.formattingScore}/100
                                                </span>
                                            </div>
                                            <div className="flex flex-col items-center p-3 rounded-xl bg-slate-900/50 border border-white/5">
                                                <span className="text-xs text-slate-500 font-semibold uppercase">Skill Match</span>
                                                <span className={`text-xl font-extrabold mt-1 ${analysis.skillMatchScore >= 75 ? 'text-emerald-400' : analysis.skillMatchScore >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                                                    {analysis.skillMatchScore}/100
                                                </span>
                                            </div>
                                        </div>
                                    </Card>

                                    {/* Detected Skills list */}
                                    <Card className="p-6">
                                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                            <Star size={18} className="text-indigo-400" />
                                            Extracted Skill Keywords
                                        </h3>
                                        <div className="flex flex-wrap gap-2">
                                            {analysis.detectedSkills.map((skill, index) => (
                                                <span 
                                                    key={index}
                                                    className="px-3 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-400 text-xs font-semibold border border-indigo-500/10 shadow-sm"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                            {analysis.detectedSkills.length === 0 && (
                                                <span className="text-sm text-slate-500 italic">No skills keywords detected.</span>
                                            )}
                                        </div>
                                    </Card>
                                </div>

                                {/* Right Side: Insights Tabbed Lists Column */}
                                <div className="lg:col-span-2 space-y-8">
                                    
                                    {/* Actionable compliance checklist */}
                                    <Card className="p-8">
                                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                            <CheckCircle2 size={22} className="text-emerald-400" />
                                            ATS Actionable Compliance Tips
                                        </h3>
                                        <div className="space-y-4">
                                            {analysis.ATSImprovementTips.map((tip, idx) => (
                                                <div key={idx} className="flex gap-4 p-4 rounded-xl bg-slate-900/40 border border-white/5 items-start hover:border-indigo-500/20 transition-colors">
                                                    <div className="mt-0.5 p-1 rounded bg-indigo-500/10 text-indigo-400">
                                                        <ArrowRight size={14} className="text-indigo-400" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm text-slate-200 font-medium">{tip}</p>
                                                    </div>
                                                </div>
                                            ))}
                                            {analysis.ATSImprovementTips.length === 0 && (
                                                <p className="text-sm text-slate-400 italic">No compliance tips generated.</p>
                                            )}
                                        </div>
                                    </Card>

                                    {/* Strengths and Weaknesses Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        
                                        {/* Strengths */}
                                        <Card className="p-6 bg-slate-900/10 border border-emerald-500/10">
                                            <h4 className="text-lg font-bold text-emerald-400 mb-4 flex items-center gap-2">
                                                <CheckCircle2 size={18} />
                                                Key Strengths
                                            </h4>
                                            <ul className="space-y-3">
                                                {analysis.strengths.map((str, idx) => (
                                                    <li key={idx} className="flex gap-3 items-start text-sm text-slate-300">
                                                        <Check size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                                                        <span>{str}</span>
                                                    </li>
                                                ))}
                                                {analysis.strengths.length === 0 && (
                                                    <li className="text-sm text-slate-500 italic">No particular strengths highlighted.</li>
                                                )}
                                            </ul>
                                        </Card>

                                        {/* Weaknesses */}
                                        <Card className="p-6 bg-slate-900/10 border border-red-500/10">
                                            <h4 className="text-lg font-bold text-red-400 mb-4 flex items-center gap-2">
                                                <AlertCircle size={18} />
                                                Missing Details / Gaps
                                            </h4>
                                            <ul className="space-y-3">
                                                {analysis.weaknesses.map((weak, idx) => (
                                                    <li key={idx} className="flex gap-3 items-start text-sm text-slate-300">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0 mt-2"></span>
                                                        <span>{weak}</span>
                                                    </li>
                                                ))}
                                                {analysis.weaknesses.length === 0 && (
                                                    <li className="text-sm text-slate-500 italic">No critical details missing.</li>
                                                )}
                                            </ul>
                                        </Card>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default ResumeAnalyzer;
