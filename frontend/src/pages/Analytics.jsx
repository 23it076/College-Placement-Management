import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import ScoreGauge from '../components/ScoreGauge';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    RadarChart,
    Radar,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
} from 'recharts';
import {
    BarChart2,
    TrendingUp,
    Users,
    Building2,
    Award,
    Target,
    Briefcase,
    FileText,
    CheckCircle2,
    Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];

const Analytics = () => {
    const { user, token } = useAuth();
    const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
    const [activeTab, setActiveTab] = useState(
        isAdmin ? 'college' : user?.role === 'hr' ? 'company' : 'student'
    );

    const [studentData, setStudentData] = useState(null);
    const [collegeData, setCollegeData] = useState(null);
    const [companyData, setCompanyData] = useState(null);
    const [companiesList, setCompaniesList] = useState([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState('');
    const [loading, setLoading] = useState(true);

    const getAuthHeader = useCallback(() => {
        const activeToken = token || localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);
        return {
            headers: {
                Authorization: `Bearer ${activeToken}`,
            },
        };
    }, [token]);

    // Fetch companies for admin company funnel selector
    useEffect(() => {
        if (isAdmin) {
            axios.get('/api/companies', getAuthHeader())
                .then(res => {
                    const list = res.data || [];
                    setCompaniesList(list);
                    if (list.length > 0 && !selectedCompanyId) {
                        setSelectedCompanyId(list[0]._id);
                    }
                })
                .catch(err => console.error('Failed to load companies for analytics:', err));
        }
    }, [isAdmin, getAuthHeader]);

    const fetchAnalytics = useCallback(async () => {
        setLoading(true);
        try {
            if (activeTab === 'student') {
                const res = await axios.get('/api/analytics/student', getAuthHeader());
                setStudentData(res.data);
            } else if (activeTab === 'college') {
                const res = await axios.get('/api/analytics/college', getAuthHeader());
                setCollegeData(res.data);
            } else if (activeTab === 'company') {
                const queryParam = selectedCompanyId ? `?companyId=${selectedCompanyId}` : '';
                const res = await axios.get(`/api/analytics/company${queryParam}`, getAuthHeader());
                setCompanyData(res.data);
            }
        } catch (error) {
            console.error('Failed to load analytics:', error);
            toast.error(error.response?.data?.message || 'Failed to load analytics data');
        } finally {
            setLoading(false);
        }
    }, [activeTab, selectedCompanyId, getAuthHeader]);

    useEffect(() => {
        fetchAnalytics();
    }, [fetchAnalytics]);


    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
            <Navbar />

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12 space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 backdrop-blur-xl p-6 rounded-2xl border border-slate-800 shadow-2xl">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                                <BarChart2 size={24} />
                            </div>
                            <h1 className="text-2xl font-extrabold text-slate-100 tracking-tight">
                                Performance & Placement Analytics
                            </h1>
                        </div>
                        <p className="text-sm text-slate-400 pl-11">
                            Real-time quantitative metrics across assessments, practice Hub, resume ATS quality, and application funnels.
                        </p>
                    </div>

                    {/* Role / Tab Selector */}
                    <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/60 self-start md:self-auto">
                        {(user?.role === 'student' || user?.role === 'admin') && (
                            <button
                                onClick={() => setActiveTab('student')}
                                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                                    activeTab === 'student'
                                        ? 'bg-indigo-600 text-white shadow-md'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Student Readiness
                            </button>
                        )}
                        {(user?.role === 'admin' || user?.role === 'superadmin') && (
                            <button
                                onClick={() => setActiveTab('college')}
                                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                                    activeTab === 'college'
                                        ? 'bg-indigo-600 text-white shadow-md'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                College Overview
                            </button>
                        )}
                        {(user?.role === 'hr' || user?.role === 'admin') && (
                            <button
                                onClick={() => setActiveTab('company')}
                                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                                    activeTab === 'company'
                                        ? 'bg-indigo-600 text-white shadow-md'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Recruitment Funnel
                            </button>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="py-24 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                        <Loader2 size={32} className="animate-spin text-indigo-400" />
                        <span className="text-sm font-medium">Aggregating analytics metrics...</span>
                    </div>
                ) : (
                    <>
                        {/* TAB 1: STUDENT PLACEMENT READINESS */}
                        {activeTab === 'student' && studentData && (
                            <div className="space-y-8">
                                {/* Top Metric Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    {/* Overall Index Card */}
                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl flex items-center justify-between shadow-xl">
                                        <div>
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Readiness Index</p>
                                            <h3 className="text-3xl font-extrabold text-white">{studentData.readinessScore}/100</h3>
                                            <p className="text-xs text-indigo-400 mt-1 font-medium">Composite Score</p>
                                        </div>
                                        <ScoreGauge score={studentData.readinessScore} size={70} strokeWidth={6} />
                                    </div>

                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Exam Pass Rate</p>
                                            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                                                <Award size={20} />
                                            </div>
                                        </div>
                                        <h3 className="text-3xl font-extrabold text-white">{studentData.assessmentStats?.passRate}%</h3>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {studentData.assessmentStats?.passedCount} passed out of {studentData.assessmentStats?.totalTaken} exams
                                        </p>
                                    </div>

                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Practice Accuracy</p>
                                            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                                                <Target size={20} />
                                            </div>
                                        </div>
                                        <h3 className="text-3xl font-extrabold text-white">{studentData.practiceStats?.overallAccuracy}%</h3>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {studentData.practiceStats?.totalCorrect} correct answers out of {studentData.practiceStats?.totalQuestionsAttempted}
                                        </p>
                                    </div>

                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Resume ATS Score</p>
                                            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                                                <FileText size={20} />
                                            </div>
                                        </div>
                                        <h3 className="text-3xl font-extrabold text-white">{studentData.resumeStats?.overallScore || 0}%</h3>
                                        <p className="text-xs text-slate-400 mt-1">
                                            ATS Score: {studentData.resumeStats?.atsScore || 0}%
                                        </p>
                                    </div>
                                </div>

                                {/* Recharts Section */}
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {/* 1. Placement Readiness Radar Chart */}
                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                                        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                                            <TrendingUp size={18} className="text-indigo-400" />
                                            Competency Radar Breakdown
                                        </h3>
                                        <div className="h-72 w-full">
                                            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                                <RadarChart data={studentData.radarData}>
                                                    <PolarGrid stroke="#334155" />
                                                    <PolarAngleAxis dataKey="subject" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                                                    <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" />
                                                    <Radar name="Student Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.5} />
                                                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                                                </RadarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>

                                    {/* 2. Application Status Funnel Pie Chart */}
                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                                        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                                            <Briefcase size={18} className="text-indigo-400" />
                                            Application Funnel Status
                                        </h3>
                                        <div className="h-72 w-full flex items-center justify-center">
                                            {studentData.applicationStats?.totalApplications === 0 ? (
                                                <p className="text-xs text-slate-400">No applications submitted yet.</p>
                                            ) : (
                                                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                                    <PieChart>
                                                        <Pie
                                                            data={studentData.applicationStats?.funnelData}
                                                            cx="50%"
                                                            cy="50%"
                                                            innerRadius={60}
                                                            outerRadius={90}
                                                            paddingAngle={5}
                                                            dataKey="count"
                                                            label={({ name, count }) => (count > 0 ? `${name}: ${count}` : '')}
                                                        >
                                                            {studentData.applicationStats?.funnelData.map((entry, index) => (
                                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                                                        <Legend />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: COLLEGE OVERVIEW & DEPARTMENT METRICS */}
                        {activeTab === 'college' && collegeData && (
                            <div className="space-y-8">
                                {/* Overview Stat Banner */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Students</p>
                                            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                                                <Users size={20} />
                                            </div>
                                        </div>
                                        <h3 className="text-3xl font-extrabold text-white">{collegeData.overview?.totalStudents}</h3>
                                        <p className="text-xs text-slate-400 mt-1">Enrolled across departments</p>
                                    </div>

                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overall Placement Rate</p>
                                            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                                                <CheckCircle2 size={20} />
                                            </div>
                                        </div>
                                        <h3 className="text-3xl font-extrabold text-white">{collegeData.overview?.overallPlacementRate}%</h3>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {collegeData.overview?.placedStudentsCount} students placed
                                        </p>
                                    </div>

                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Registered Companies</p>
                                            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                                                <Building2 size={20} />
                                            </div>
                                        </div>
                                        <h3 className="text-3xl font-extrabold text-white">{collegeData.overview?.totalCompanies}</h3>
                                        <p className="text-xs text-slate-400 mt-1">Active placement drives</p>
                                    </div>

                                    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Applications</p>
                                            <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400">
                                                <Briefcase size={20} />
                                            </div>
                                        </div>
                                        <h3 className="text-3xl font-extrabold text-white">{collegeData.overview?.totalApplications}</h3>
                                        <p className="text-xs text-slate-400 mt-1">Application submissions</p>
                                    </div>
                                </div>

                                {/* Departmental Performance Bar Chart */}
                                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                                    <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                                        <BarChart2 size={18} className="text-indigo-400" />
                                        Departmental Placement Rate (%) & Resume ATS Scores
                                    </h3>
                                    <div className="h-80 w-full">
                                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                            <BarChart data={collegeData.departmentMetrics}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                                <XAxis dataKey="department" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                                                <YAxis stroke="#94a3b8" domain={[0, 100]} />
                                                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                                                <Legend />
                                                <Bar dataKey="placementRate" name="Placement Rate (%)" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="avgResumeScore" name="Avg Resume Score" fill="#10b981" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: HR RECRUITMENT FUNNEL */}
                        {activeTab === 'company' && companyData && (
                            <div className="space-y-8">
                                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-100">{companyData.company?.name}</h3>
                                            <p className="text-xs text-slate-400">{companyData.company?.role} • CTC: ₹{companyData.company?.ctc} LPA</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {isAdmin && companiesList.length > 0 && (
                                                <select
                                                    value={selectedCompanyId}
                                                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                                                    className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                                                >
                                                    {companiesList.map(c => (
                                                        <option key={c._id} value={c._id}>
                                                            {c.name} ({c.role})
                                                        </option>
                                                    ))}
                                                </select>
                                            )}
                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                                {companyData.totalApplications} Applicants
                                            </span>
                                        </div>
                                    </div>


                                    {/* Funnel Bar Chart */}
                                    <div className="h-80 w-full pt-4">
                                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                            <BarChart data={companyData.funnelData}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                                <XAxis dataKey="stage" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                                                <YAxis stroke="#94a3b8" />
                                                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                                                <Bar dataKey="count" name="Applicants" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
};

export default Analytics;
