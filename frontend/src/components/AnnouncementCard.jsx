import React from 'react';
import Card from './Card';
import { 
    AlertTriangle, Check, Download, Calendar, User, Info, 
    ArrowRight, Bell, Volume2, ShieldAlert
} from 'lucide-react';

const AnnouncementCard = ({ announcement, currentUserId, onMarkAsRead, isStudent }) => {
    const { 
        _id, title, content, priority, creatorId, 
        attachmentUrl, readBy, createdAt 
    } = announcement;

    const isRead = readBy?.includes(currentUserId);

    // Get color theme based on priority
    const getPriorityTheme = () => {
        switch (priority) {
            case 'Critical':
                return {
                    badge: 'bg-red-500/10 text-red-400 border-red-500/20 animate-pulse',
                    icon: <ShieldAlert className="w-4 h-4 text-red-500" />,
                    bgGlow: 'before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-red-500/5 before:blur-xl'
                };
            case 'High':
                return {
                    badge: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
                    icon: <AlertTriangle className="w-4 h-4 text-orange-500" />,
                    bgGlow: ''
                };
            case 'Medium':
                return {
                    badge: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
                    icon: <Volume2 className="w-4 h-4 text-purple-400" />,
                    bgGlow: ''
                };
            default:
                return {
                    badge: 'bg-slate-800 text-slate-400 border-slate-700',
                    icon: <Bell className="w-4 h-4 text-slate-400" />,
                    bgGlow: ''
                };
        }
    };

    const theme = getPriorityTheme();

    return (
        <Card className={`relative p-6 flex flex-col justify-between overflow-hidden border border-white/5 bg-slate-900/40 hover:border-white/10 transition-all duration-300 ${theme.bgGlow}`}>
            <div className="space-y-4">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${theme.badge}`}>
                        {theme.icon}
                        {priority}
                    </span>
                    
                    <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(createdAt).toLocaleDateString(undefined, { 
                            month: 'short', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        })}
                    </span>
                </div>

                {/* Body */}
                <div className="space-y-2">
                    <h3 className="text-lg font-bold text-white leading-snug tracking-tight">{title}</h3>
                    <p className="text-slate-300 text-sm whitespace-pre-line leading-relaxed">{content}</p>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-4">
                
                {/* Author Info */}
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <User className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-200">{creatorId?.name || 'College Admin'}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">College Officer</p>
                    </div>
                </div>

                {/* Action Items */}
                <div className="flex items-center gap-3">
                    {/* Attachment Link */}
                    {attachmentUrl && (
                        <a 
                            href={attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 text-xs font-bold rounded-xl bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 transition flex items-center gap-1.5"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Attachment
                        </a>
                    )}

                    {/* Student Read/Unread toggles */}
                    {isStudent && (
                        isRead ? (
                            <span className="px-3 py-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 rounded-xl border border-emerald-500/15 flex items-center gap-1">
                                <Check className="w-4 h-4" />
                                Read
                            </span>
                        ) : (
                            <button 
                                onClick={() => onMarkAsRead(_id)}
                                className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/10 hover:shadow-indigo-500/20 flex items-center gap-1.5 active:scale-95"
                            >
                                Mark as Read
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        )
                    )}
                </div>

            </div>
        </Card>
    );
};

export default AnnouncementCard;
