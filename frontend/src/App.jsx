import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ManageCompanies from './pages/ManageCompanies';
import ManageApplications from './pages/ManageApplications';
import ManageStudents from './pages/ManageStudents';
import StudentDetails from './pages/StudentDetails';
import StudentApplications from './pages/StudentApplications';
import Profile from './pages/Profile';
import TakeAssessment from './pages/TakeAssessment';
import AssessmentResult from './pages/AssessmentResult';
import AssessmentReport from './pages/AssessmentReport';
import Practice from './pages/Practice';
import ContestHub from './pages/ContestHub';
import ContestLeaderboard from './pages/ContestLeaderboard';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import SkillGapAnalyzer from './pages/SkillGapAnalyzer';
import Announcements from './pages/Announcements';
import Messages from './pages/Messages';
import Analytics from './pages/Analytics';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/ProtectedRoute';
import { Toaster } from 'react-hot-toast';

function App() {
    return (
        <Router>
            <div className="w-full min-h-screen bg-slate-950">
                <Toaster position="top-right" toastOptions={{
                    style: {
                        background: '#1e293b',
                        color: '#fff',
                        border: '1px solid rgba(255,255,255,0.1)',
                    },
                    success: {
                        iconTheme: {
                            primary: '#10b981',
                            secondary: '#1e293b',
                        },
                    },
                }} />
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Protected Routes */}
                    <Route element={<ProtectedRoute />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/companies" element={<ManageCompanies />} />
                        <Route path="/applications" element={<ManageApplications />} />
                        <Route path="/students" element={<ManageStudents />} />
                        <Route path="/students/:id" element={<StudentDetails />} />
                        <Route path="/my-applications" element={<StudentApplications />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/resume-analyzer" element={<ResumeAnalyzer />} />
                        <Route path="/skill-gap" element={<SkillGapAnalyzer />} />
                        <Route path="/announcements" element={<Announcements />} />
                        <Route path="/messages" element={<Messages />} />
                        <Route path="/analytics" element={<Analytics />} />
                        <Route path="/practice" element={<Practice />} />
                        <Route path="/contests" element={<ContestHub />} />
                        <Route path="/contests/:id/leaderboard" element={<ContestLeaderboard />} />
                        <Route path="/assessments/:id/take" element={<TakeAssessment />} />
                        <Route path="/assessments/:id/results" element={<AssessmentResult />} />
                        <Route path="/assessments/:id/report" element={<AssessmentReport />} />
                    </Route>

                    {/* Default Redirects */}
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </div>
        </Router>
    )
}

export default App
