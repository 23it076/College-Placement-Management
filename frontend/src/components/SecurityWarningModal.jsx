import React from 'react';

const SecurityWarningModal = ({ isOpen, violationType, violationCount, onAcknowledge }) => {
    if (!isOpen) return null;

    let title = "Security Alert";
    let message = "A security event was detected during your assessment.";

    if (violationType === 'TAB_SWITCH') {
        title = "Tab Switch Detected";
        message = "Navigating away from the exam tab is prohibited. This activity has been recorded.";
    } else if (violationType === 'FULLSCREEN_EXIT') {
        title = "Fullscreen Mode Exited";
        message = "Exiting full screen mode is prohibited during the examination.";
    } else if (violationType === 'CLIPBOARD') {
        title = "Clipboard Interaction Blocked";
        message = "Copying, pasting, or opening context menus is restricted in Secure Assessment Mode.";
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
            <div className="bg-slate-900 border border-red-500/50 shadow-2xl rounded-2xl max-w-md w-full p-6 text-center shadow-red-500/10">
                <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>

                <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
                <p className="text-sm text-slate-300 mb-6 leading-relaxed">
                    {message}
                </p>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 mb-6 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Recorded Violations:</span>
                    <span className="font-semibold text-red-400 px-2 py-0.5 rounded bg-red-500/10 border border-red-500/20">
                        {violationCount} Event(s)
                    </span>
                </div>

                <button
                    onClick={onAcknowledge}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 px-4 rounded-xl transition duration-200 shadow-lg shadow-red-600/20"
                >
                    I Understand & Resume Exam
                </button>
            </div>
        </div>
    );
};

export default SecurityWarningModal;
