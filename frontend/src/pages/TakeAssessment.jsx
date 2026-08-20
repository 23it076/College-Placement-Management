import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import AssessmentTimer from '../components/AssessmentTimer';
import QuestionCard from '../components/QuestionCard';
import SecurityWarningModal from '../components/SecurityWarningModal';

const TakeAssessment = () => {
    const { id: assessmentId } = useParams();
    const navigate = useNavigate();

    const [assessment, setAssessment] = useState(null);
    const [attempt, setAttempt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState({}); // { questionId: selectedIndex }
    const [markedForReview, setMarkedForReview] = useState({}); // { questionId: true/false }
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Security states
    const [warningModalOpen, setWarningModalOpen] = useState(false);
    const [violationType, setViolationType] = useState('');
    const [violationCount, setViolationCount] = useState(0);

    const violationCountRef = useRef(0);
    violationCountRef.current = violationCount;

    // Fetch assessment details and start/resume attempt
    const getToken = () => localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);

    useEffect(() => {
        const initExam = async () => {
            try {
                const token = getToken();
                const config = { headers: { Authorization: `Bearer ${token}` } };

                // 1. Fetch assessment
                const { data: assessmentData } = await axios.get(`/api/assessments/${assessmentId}`, config);
                setAssessment(assessmentData);

                // 2. Start or retrieve attempt
                const { data: attemptData } = await axios.post('/api/attempts/start', { assessmentId }, config);
                setAttempt(attemptData);

                // Populate any existing answers if resuming
                if (attemptData.answers && attemptData.answers.length > 0) {
                    const ansMap = {};
                    attemptData.answers.forEach(a => {
                        if (a.selectedOptionIndex !== undefined && a.selectedOptionIndex !== -1) {
                            ansMap[a.questionId] = a.selectedOptionIndex;
                        }
                    });
                    setSelectedAnswers(ansMap);
                }

                if (attemptData.securityViolations) {
                    setViolationCount(attemptData.securityViolations);
                }
            } catch (error) {
                console.error('Error starting assessment:', error);
                toast.error(error.response?.data?.message || 'Failed to initialize assessment');
                navigate('/dashboard');
            } finally {
                setLoading(false);
            }
        };

        initExam();
    }, [assessmentId, navigate]);

    // Function to log security violations to backend
    const logViolation = useCallback(async (type) => {
        const newCount = violationCountRef.current + 1;
        setViolationCount(newCount);
        setViolationType(type);
        setWarningModalOpen(true);

        try {
            const token = getToken();
            await axios.post('/api/security/logs', {
                eventType: type,
                severity: 'MEDIUM',
                metadata: { assessmentId, attemptId: attempt?._id, count: newCount }
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (err) {
            console.error('Failed to log security violation:', err);
        }
    }, [assessmentId, attempt]);

    // Setup event listeners for integrity monitoring
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                logViolation('TAB_SWITCH');
            }
        };

        const handleFullscreenChange = () => {
            if (!document.fullscreenElement) {
                logViolation('FULLSCREEN_EXIT');
            }
        };

        const handlePreventDefault = (e) => {
            e.preventDefault();
            logViolation('CLIPBOARD');
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('copy', handlePreventDefault);
        document.addEventListener('paste', handlePreventDefault);
        document.addEventListener('contextmenu', handlePreventDefault);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('copy', handlePreventDefault);
            document.removeEventListener('paste', handlePreventDefault);
            document.removeEventListener('contextmenu', handlePreventDefault);
        };
    }, [logViolation]);

    // Option select handler
    const handleSelectOption = (optionIndex) => {
        if (!assessment?.questions[currentQuestionIndex]) return;
        const qId = assessment.questions[currentQuestionIndex]._id;
        setSelectedAnswers(prev => ({
            ...prev,
            [qId]: optionIndex
        }));
    };

    // Toggle Mark for Review
    const handleToggleMarkForReview = () => {
        if (!assessment?.questions[currentQuestionIndex]) return;
        const qId = assessment.questions[currentQuestionIndex]._id;
        setMarkedForReview(prev => ({
            ...prev,
            [qId]: !prev[qId]
        }));
    };

    // Clear Selection
    const handleClearSelection = () => {
        if (!assessment?.questions[currentQuestionIndex]) return;
        const qId = assessment.questions[currentQuestionIndex]._id;
        setSelectedAnswers(prev => {
            const copy = { ...prev };
            delete copy[qId];
            return copy;
        });
    };

    // Submit Assessment handler
    const handleSubmitAssessment = async (isAutoSubmit = false) => {
        if (isSubmitting) return;

        if (!isAutoSubmit && !window.confirm('Are you sure you want to submit your assessment?')) {
            return;
        }

        setIsSubmitting(true);
        try {
            const token = getToken();

            // Format answers array
            const answersArray = assessment.questions.map(q => ({
                questionId: q._id,
                selectedOptionIndex: selectedAnswers[q._id] !== undefined ? selectedAnswers[q._id] : -1
            }));

            const { data } = await axios.post(`/api/attempts/${attempt._id}/submit`, {
                answers: answersArray,
                securityViolations: violationCount,
                isAutoSubmit
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            toast.success(isAutoSubmit ? 'Time expired. Assessment submitted automatically!' : 'Assessment submitted successfully!');
            navigate(`/assessments/${assessmentId}/results`, { state: { result: data } });
        } catch (error) {
            console.error('Submit assessment error:', error);
            toast.error(error.response?.data?.message || 'Failed to submit assessment');
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm font-medium">Initializing Secure Exam Session...</p>
                </div>
            </div>
        );
    }

    const questions = assessment?.questions || [];
    const currentQuestion = questions[currentQuestionIndex];
    const currentQId = currentQuestion?._id;

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col select-none">
            {/* Security Warning Overlay Modal */}
            <SecurityWarningModal
                isOpen={warningModalOpen}
                violationType={violationType}
                violationCount={violationCount}
                onAcknowledge={() => setWarningModalOpen(false)}
            />

            {/* Fixed Control Bar Header */}
            <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-6 py-3 flex items-center justify-between sticky top-0 z-40">
                <div className="flex items-center gap-4">
                    <h1 className="text-base font-bold text-white truncate max-w-xs sm:max-w-md">
                        {assessment?.title}
                    </h1>
                    <span className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md border border-slate-700 font-mono">
                        Q {currentQuestionIndex + 1} / {questions.length}
                    </span>
                </div>

                <div className="flex items-center gap-6">
                    {/* Synced Timer */}
                    <AssessmentTimer
                        startTime={attempt?.startTime}
                        durationMinutes={assessment?.durationMinutes}
                        onTimeExpired={() => handleSubmitAssessment(true)}
                    />

                    {/* Integrity Badge */}
                    <div className="hidden md:flex items-center gap-2 text-xs bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span className="text-slate-400">Monitored</span>
                        {violationCount > 0 && (
                            <span className="text-red-400 font-semibold ml-1">
                                ({violationCount} warning{violationCount > 1 ? 's' : ''})
                            </span>
                        )}
                    </div>

                    <button
                        onClick={() => handleSubmitAssessment(false)}
                        disabled={isSubmitting}
                        className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shadow-lg shadow-red-600/20 disabled:opacity-50"
                    >
                        {isSubmitting ? 'Submitting...' : 'End & Submit'}
                    </button>
                </div>
            </header>

            {/* Main Active Exam Viewport */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Left/Main Question Card Viewport */}
                <div className="lg:col-span-3 flex flex-col">
                    <QuestionCard
                        question={currentQuestion}
                        questionIndex={currentQuestionIndex}
                        totalQuestions={questions.length}
                        selectedOption={selectedAnswers[currentQId]}
                        isMarkedForReview={markedForReview[currentQId]}
                        onSelectOption={handleSelectOption}
                        onToggleMarkForReview={handleToggleMarkForReview}
                        onClearSelection={handleClearSelection}
                    />

                    {/* Footer Navigation Buttons */}
                    <div className="flex items-center justify-between mt-6">
                        <button
                            onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                            disabled={currentQuestionIndex === 0}
                            className="bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-200 border border-slate-700 font-medium px-5 py-2.5 rounded-xl transition text-sm flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                            </svg>
                            Previous
                        </button>

                        <button
                            onClick={() => setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1))}
                            disabled={currentQuestionIndex === questions.length - 1}
                            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-medium px-5 py-2.5 rounded-xl transition text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                        >
                            Next
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Question Navigator Drawer */}
                <div className="lg:col-span-1 bg-slate-900/70 backdrop-blur-md border border-white/10 shadow-2xl rounded-2xl p-5 flex flex-col h-fit">
                    <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">
                        Question Palette
                    </h3>

                    {/* Question Grid */}
                    <div className="grid grid-cols-5 gap-2 mb-6">
                        {questions.map((q, idx) => {
                            const isCurrent = idx === currentQuestionIndex;
                            const isAnswered = selectedAnswers[q._id] !== undefined && selectedAnswers[q._id] !== -1;
                            const isMarked = markedForReview[q._id];

                            let statusClasses = 'bg-slate-950 text-slate-400 border-slate-800';

                            if (isCurrent) {
                                statusClasses = 'ring-2 ring-indigo-500 bg-indigo-600/20 text-white font-bold border-indigo-500';
                            } else if (isMarked) {
                                statusClasses = 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-semibold';
                            } else if (isAnswered) {
                                statusClasses = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-semibold';
                            }

                            return (
                                <button
                                    key={q._id}
                                    onClick={() => setCurrentQuestionIndex(idx)}
                                    className={`w-10 h-10 rounded-xl text-xs flex items-center justify-center border transition-all ${statusClasses}`}
                                >
                                    {idx + 1}
                                </button>
                            );
                        })}
                    </div>

                    {/* Grid Legend */}
                    <div className="space-y-2 pt-4 border-t border-slate-800/80 text-xs">
                        <div className="flex items-center gap-2 text-slate-400">
                            <span className="w-3 h-3 rounded bg-emerald-500/20 border border-emerald-500/40"></span>
                            <span>Answered</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400">
                            <span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500/40"></span>
                            <span>Marked for Review</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400">
                            <span className="w-3 h-3 rounded bg-slate-950 border border-slate-800"></span>
                            <span>Unanswered</span>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default TakeAssessment;
