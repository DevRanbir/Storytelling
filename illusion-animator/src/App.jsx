import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Library from './pages/Library';
import StoryPlayer from './pages/StoryPlayer';
import Generate from './pages/Generate';
import Auth from './pages/Auth';

const ProtectedRoute = ({ children }) => {
    const { currentUser } = useAuth();
    if (!currentUser) {
        return <Navigate to="/auth" />;
    }
    return children;
};

const AppContent = () => {
    const { pathname } = useLocation();
    const hideGlobalLogo = pathname === '/' || pathname.startsWith('/generate') || pathname.startsWith('/library');

    return (
        <>
            {!hideGlobalLogo && (
                <div className="fixed inset-0 z-0 flex items-center justify-center pointer-events-none">
                    <img src="/Logo.svg" alt="" className="w-[60vw] max-w-[600px] h-auto opacity-[0.15] invert" />
                </div>
            )}
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/library" element={
                    <ProtectedRoute>
                        <Library />
                    </ProtectedRoute>
                } />
                <Route path="/story/:id" element={
                    <ProtectedRoute>
                        <StoryPlayer />
                    </ProtectedRoute>
                } />
                <Route path="/generate/:id" element={
                    <ProtectedRoute>
                        <Generate />
                    </ProtectedRoute>
                } />
            </Routes>
        </>
    );
};

function App() {
    return (
        <AuthProvider>
            <Router>
                <AppContent />
            </Router>
        </AuthProvider>
    );
}

export default App;
