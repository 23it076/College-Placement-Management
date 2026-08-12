import React, { useState, useEffect } from 'react';

const AssessmentTimer = ({ startTime, durationMinutes, onTimeExpired }) => {
    const [timeLeft, setTimeLeft] = useState(null);

    useEffect(() => {
        if (!startTime || !durationMinutes) return;

        const start = new Date(startTime).getTime();
        const durationMs = durationMinutes * 60 * 1000;
        const endTime = start + durationMs;

        const updateTimer = () => {
            const now = new Date().getTime();
            const difference = endTime - now;

            if (difference <= 0) {
                setTimeLeft(0);
                if (onTimeExpired) onTimeExpired();
            } else {
                setTimeLeft(Math.floor(difference / 1000));
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);

        return () => clearInterval(interval);
    }, [startTime, durationMinutes, onTimeExpired]);

    if (timeLeft === null) return null;

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const isWarning = minutes < 5;

    return (
        <div className={`flex items-center gap-2 font-mono text-lg font-semibold px-4 py-1.5 rounded-xl border transition-colors ${
            isWarning 
                ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse' 
                : 'bg-slate-900 border-slate-800 text-indigo-300'
        }`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </span>
        </div>
    );
};

export default AssessmentTimer;
