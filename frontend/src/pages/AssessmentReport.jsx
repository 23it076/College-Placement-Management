import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const AssessmentReport = () => {
    const { id: assessmentId } = useParams();
    const navigate = useNavigate();

    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');

    const getToken = () => localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const token = getToken();
                const { data } = await axios.get(`/api/attempts/assessment/${assessmentId}/report`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setReportData(data);
            } catch (error) {
                console.error('Error fetching report:', error);
                toast.error(error.response?.data?.message || 'Failed to load report');
            } finally {
                setLoading(false);
            }
        };

        fetchReport();
    }, [assessmentId]);

    const handleExportExcel = async () => {
        try {
            const token = getToken();
            const response = await axios.get(`/api/attempts/assessment/${assessmentId}/export`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Assessment_Report_${assessmentId}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();

            toast.success('Report exported to Excel successfully!');
        } catch (error) {
            console.error('Excel Export error:', error);
            toast.error('Failed to export Excel report');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm font-medium">Generating Candidate Performance Report...</p>
                </div>
            </div>
        );
    }

    const assessment = reportData?.assessment || {};
    const attempts = reportData?.attempts || [];

    // Filter attempts
    const filteredAttempts = attempts.filter(att => {
        const studentName = att.studentId?.name || '';
        const studentEmail = att.studentId?.email || '';
        const dept = att.studentId?.department || '';

        const matchesSearch = studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              studentEmail.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDept = !departmentFilter || dept === departmentFilter;

        return matchesSearch && matchesDept;
    });

    // Unique departments
    const departments = Array.from(new Set(attempts.map(a => a.studentId?.department).filter(Boolean)));

    // Analytics
    const totalCount = attempts.length;
    const passedCount = attempts.filter(a => a.totalScore >= (assessment.passingMarks || 0)).length;
    const passRate = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
    const avgScore = totalCount > 0 ? (attempts.reduce((acc, a) => acc + a.totalScore, 0) / totalCount).toFixed(1) : 0;
    const totalViolations = attempts.reduce((acc, a) => acc + (a.securityViolations || 0), 0);

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header Bar */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-white">{assessment.title || 'Assessment Report'}</h1>
                        <p className="text-sm text-slate-400 mt-1">Candidate Submissions & Proctoring Audit Report</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleExportExcel}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Export Excel (.xlsx)
                        </button>
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl border border-slate-700 transition"
                        >
                            Back
                        </button>
                    </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 rounded-2xl">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Total Candidates</span>
                        <div className="text-2xl font-bold text-white mt-1">{totalCount}</div>
                    </div>
                    <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 rounded-2xl">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Pass Rate</span>
                        <div className="text-2xl font-bold text-emerald-400 mt-1">{passRate}%</div>
                        <span className="text-xs text-slate-400">{passedCount} Passed</span>
                    </div>
                    <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 rounded-2xl">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Average Score</span>
                        <div className="text-2xl font-bold text-indigo-400 mt-1">{avgScore} <span className="text-sm font-normal text-slate-400">/ {assessment.totalMarks}</span></div>
                    </div>
                    <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 rounded-2xl">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Flagged Violations</span>
                        <div className="text-2xl font-bold text-amber-400 mt-1">{totalViolations}</div>
                    </div>
                </div>

                {/* Search and Filters */}
                <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="w-full sm:w-72">
                        <input
                            type="text"
                            placeholder="Search by student name or email..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-950/80 border border-slate-800 text-white text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
                        />
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <select
                            value={departmentFilter}
                            onChange={e => setDepartmentFilter(e.target.value)}
                            className="bg-slate-950/80 border border-slate-800 text-slate-300 text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
                        >
                            <option value="">All Departments</option>
                            {departments.map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Candidate Performance Data Table */}
                <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-300">
                            <thead className="bg-slate-950/80 text-slate-400 font-semibold uppercase border-b border-slate-800">
                                <tr>
                                    <th className="px-4 py-3.5">Rank</th>
                                    <th className="px-4 py-3.5">Candidate Name</th>
                                    <th className="px-4 py-3.5">Email</th>
                                    <th className="px-4 py-3.5">Department</th>
                                    <th className="px-4 py-3.5 text-center">Score</th>
                                    <th className="px-4 py-3.5 text-center">Status</th>
                                    <th className="px-4 py-3.5 text-center">Violations</th>
                                    <th className="px-4 py-3.5">Submitted At</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {filteredAttempts.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="px-4 py-8 text-center text-slate-500">
                                            No candidate attempt records match your criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredAttempts.map((att, idx) => {
                                        const isPassed = att.totalScore >= (assessment.passingMarks || 0);
                                        return (
                                            <tr key={att._id} className="hover:bg-slate-800/40 transition">
                                                <td className="px-4 py-3 font-mono font-bold text-indigo-400">#{idx + 1}</td>
                                                <td className="px-4 py-3 font-medium text-white">{att.studentId?.name || 'N/A'}</td>
                                                <td className="px-4 py-3 text-slate-400">{att.studentId?.email || 'N/A'}</td>
                                                <td className="px-4 py-3 text-slate-300">{att.studentId?.department || 'N/A'}</td>
                                                <td className="px-4 py-3 text-center font-extrabold text-white">
                                                    {att.totalScore}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                                        isPassed 
                                                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                                                            : 'bg-red-500/10 border-red-500/30 text-red-400'
                                                    }`}>
                                                        {isPassed ? 'PASSED' : 'FAILED'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    {att.securityViolations > 0 ? (
                                                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-400">
                                                            {att.securityViolations} Event(s)
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-500 font-mono">0</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                                                    {att.submitTime ? new Date(att.submitTime).toLocaleString() : 'In Progress'}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AssessmentReport;
