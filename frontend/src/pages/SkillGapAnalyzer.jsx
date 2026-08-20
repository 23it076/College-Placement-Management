import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
    Target, BookOpen, AlertTriangle, CheckCircle, ExternalLink, 
    Clock, Trophy, GraduationCap, Code, ArrowRight, Loader2
} from 'lucide-react';

const ROLES = [
    'Software Engineer',
    'Frontend Developer',
    'Backend Developer',
    'DevOps Engineer',
    'Data Scientist',
    'Cloud Architect'
];

const SkillGapAnalyzer = () => {
    const [selectedRole, setSelectedRole] = useState('');
    const [profile, setProfile] = useState(null);
    const [analysis, setAnalysis] = useState(null);
    const [loadingAnalysis, setLoadingAnalysis] = useState(false);
    const [loadingProfile, setLoadingProfile] = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/students/profile');
                setProfile(res.data);
                // Pre-populate with first role by default
                setSelectedRole(ROLES[0]);
            } catch (err) {
                toast.error('Failed to load student profile');
            } finally {
                setLoadingProfile(false);
            }
        };
        fetchProfile();
    }, []);

    // Perform analysis whenever target role changes
    useEffect(() => {
        if (!selectedRole) return;

        const performGapAnalysis = async () => {
            setLoadingAnalysis(true);
            try {
                const res = await api.post('/skills/gap-analysis', { targetRole: selectedRole });
                setAnalysis(res.data);
            } catch (err) {
                toast.error(err.response?.data?.message || 'Failed to analyze skill gap');
            } finally {
                setLoadingAnalysis(false);
            }
        };

        performGapAnalysis();
    }, [selectedRole]);

    // Calculate readiness percentage
    const getReadinessScore = () => {
        if (!analysis) return 0;
        const total = analysis.requiredSkills.length;
        const missing = analysis.missingSkills.length;
        if (total === 0) return 100;
        return Math.round(((total - missing) / total) * 100);
    };

    const readinessScore = getReadinessScore();

    // Determine status badge details based on readiness
    const getReadinessStatus = (score) => {
        if (score < 40) return {
            label: 'Critical Gaps Found',
            color: 'text-red-400 bg-red-500/10 border-red-500/20',
            barColor: 'bg-red-500'
        };
        if (score < 80) return {
            label: 'Approaching Readiness',
            color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
            barColor: 'bg-amber-500'
        };
        return {
            label: 'Job Market Ready',
            color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            barColor: 'bg-emerald-500'
        };
    };

    const status = getReadinessStatus(readinessScore);

    if (loadingProfile) {
        return (
            <div className="min-h-screen bg-slate-950 text-slate-100 pt-24 flex items-center justify-center">
                <Navbar />
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                    <p className="text-slate-400 font-medium">Loading Skill Gap Analyzer...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 pt-24 pb-16">
            <Navbar />
            <div className="max-w-7xl mx-auto px-8 space-y-8">
                
                {/* Header section */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent flex items-center gap-2">
                            <Target className="text-indigo-400" />
                            AI Skill Gap & Certification Planner
                        </h1>
                        <p className="text-slate-400 mt-1">Select a target career path, calculate missing skills, and unlock verified certification roadmaps.</p>
                    </div>

                    {/* Target role dropdown selector */}
                    <div className="flex items-center gap-3 self-start">
                        <span className="text-sm font-semibold text-slate-400">Target Role:</span>
                        <select 
                            id="target-role-select"
                            value={selectedRole}
                            onChange={(e) => setSelectedRole(e.target.value)}
                            className="bg-slate-900 border border-white/10 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer font-medium"
                        >
                            {ROLES.map((role) => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>
                    </div>
                </header>

                {loadingAnalysis ? (
                    <div className="flex flex-col items-center justify-center py-20 space-y-4">
                        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                        <p className="text-slate-500 text-sm font-medium">Running delta computations...</p>
                    </div>
                ) : (
                    analysis && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            
                            {/* Left Side: Score & Skills Grid */}
                            <div className="lg:col-span-1 space-y-8">
                                
                                {/* Readiness Bar Card */}
                                <Card className="p-6 bg-slate-900/30 backdrop-blur-xl border border-white/5 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-bold text-white">Role Readiness</h3>
                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${status.color}`}>
                                            {status.label}
                                        </span>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <div className="flex justify-between items-end">
                                            <span className="text-3xl font-extrabold text-white">{readinessScore}%</span>
                                            <span className="text-xs text-slate-500 font-semibold uppercase">Readiness Score</span>
                                        </div>
                                        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-1000 ease-out ${status.barColor}`} 
                                                style={{ width: `${readinessScore}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t border-white/5 text-xs text-slate-500 flex gap-2">
                                        <Info size={14} className="shrink-0 text-slate-400" />
                                        <span>Matches your possessed skills against {analysis.requiredSkills.length} benchmark required skills for this role.</span>
                                    </div>
                                </Card>

                                {/* Possessed Skills matching role */}
                                <Card className="p-6">
                                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                        <CheckCircle size={18} className="text-emerald-400" />
                                        Possessed Match Skills ({analysis.requiredSkills.length - analysis.missingSkills.length})
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {analysis.requiredSkills
                                            .filter(skill => !analysis.missingSkills.map(s => s.toLowerCase()).includes(skill.toLowerCase()))
                                            .map((skill, index) => (
                                                <span 
                                                    key={index}
                                                    className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/10 flex items-center gap-1.5"
                                                >
                                                    <CheckCircle size={12} />
                                                    {skill}
                                                </span>
                                            ))}
                                        {(analysis.requiredSkills.length - analysis.missingSkills.length) === 0 && (
                                            <p className="text-sm text-slate-500 italic">No possessed skills match this role requirements.</p>
                                        )}
                                    </div>
                                </Card>

                                {/* Missing Skills (Gap) */}
                                <Card className="p-6">
                                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                        <AlertTriangle size={18} className="text-red-400" />
                                        Identified Skill Gaps ({analysis.missingSkills.length})
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {analysis.missingSkills.map((skill, index) => (
                                            <span 
                                                key={index}
                                                className="px-3 py-1.5 rounded-xl bg-red-500/10 text-red-400 text-xs font-semibold border border-red-500/10 flex items-center gap-1.5"
                                            >
                                                <AlertTriangle size={12} />
                                                {skill}
                                            </span>
                                        ))}
                                        {analysis.missingSkills.length === 0 && (
                                            <p className="text-sm text-emerald-400 font-semibold flex items-center gap-1">
                                                <CheckCircle size={14} />
                                                Perfect! You possess all required skills.
                                            </p>
                                        )}
                                    </div>
                                </Card>

                            </div>

                            {/* Right Side: Recommendations Grid */}
                            <div className="lg:col-span-2 space-y-6">
                                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                    <GraduationCap size={22} className="text-indigo-400" />
                                    Verified Course Recommendations
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {analysis.recommendations.map((cert) => (
                                        <Card key={cert._id} className="p-6 bg-slate-900/40 border border-white/5 hover:border-indigo-500/30 transition-all flex flex-col justify-between group">
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-start gap-2">
                                                    <div>
                                                        <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">{cert.provider}</span>
                                                        <h4 className="font-bold text-white mt-0.5 group-hover:text-indigo-400 transition-colors">{cert.name}</h4>
                                                    </div>
                                                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${cert.isFree ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                                                        {cert.isFree ? 'FREE' : 'PAID'}
                                                    </span>
                                                </div>

                                                <div className="flex gap-4 text-xs text-slate-400">
                                                    <span className="flex items-center gap-1">
                                                        <Clock size={14} />
                                                        {cert.estimatedHours}h estimated
                                                    </span>
                                                    <span className="flex items-center gap-1">
                                                        <Trophy size={14} />
                                                        {cert.difficulty}
                                                    </span>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wide">Skills Covered:</span>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {cert.skillsCovered.map((skill, sIdx) => (
                                                            <span key={sIdx} className="px-2 py-0.5 rounded bg-slate-950 text-[10px] text-slate-400 font-medium">
                                                                {skill}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-6 pt-4 border-t border-white/5 flex justify-end">
                                                <a 
                                                    href={cert.officialUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600/10 text-indigo-400 border border-indigo-500/10 hover:bg-indigo-600 hover:text-white transition-all flex items-center gap-1.5"
                                                >
                                                    View Official Course
                                                    <ExternalLink size={12} />
                                                </a>
                                            </div>
                                        </Card>
                                    ))}
                                    
                                    {analysis.recommendations.length === 0 && (
                                        <div className="col-span-2 text-center py-12 bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl">
                                            <GraduationCap className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                                            <p className="text-slate-500 font-medium">No verified courses matched your target career path.</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                        </div>
                    )
                )}

            </div>
        </div>
    );
};

// Internal icon mapping helper
const Info = ({ size = 16, className = '' }) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
    </svg>
);

export default SkillGapAnalyzer;
