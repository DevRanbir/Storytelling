import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function AuthForm() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, signup, loginWithGoogle } = useAuth();
    const navigate = useNavigate();

    async function handleGoogleLogin() {
        setError('');
        setLoading(true);
        try {
            await loginWithGoogle();
            navigate('/library');
        } catch (err) {
            setError('Failed to log in with Google: ' + err.message);
        }
        setLoading(false);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (isLogin) {
                await login(email, password);
            } else {
                await signup(email, password);
            }
            navigate('/library');
        } catch (err) {
            setError('Failed to ' + (isLogin ? 'log in' : 'sign up') + ': ' + err.message);
        }
        setLoading(false);
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="z-10 bg-sidebar border border-border p-8 rounded-2xl shadow-2xl w-full max-w-md text-left"
        >
            <h2 className="text-3xl font-serif font-bold text-center mb-6">
                {isLogin ? 'Welcome Back' : 'Join StoryMotion'}
            </h2>

            {error && <div className="bg-destructive/20 text-destructive p-3 rounded mb-4 text-sm">{error}</div>}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                    <label className="block text-sm font-medium mb-1 text-muted-foreground">Email</label>
                    <input
                        type="email"
                        required
                        className="w-full px-4 py-3 rounded-lg bg-background border border-input focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1 text-muted-foreground">Password</label>
                    <input
                        type="password"
                        required
                        className="w-full px-4 py-3 rounded-lg bg-background border border-input focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>

                <button
                    disabled={loading}
                    type="submit"
                    className="w-full py-3 mt-4 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all flex items-center justify-center"
                >
                    {loading ? 'Processing...' : (isLogin ? 'Log In' : 'Sign Up')}
                </button>
            </form>

            <div className="flex items-center gap-4 my-6">
                <div className="h-[1px] bg-border flex-1" />
                <span className="text-xs text-muted-foreground uppercase tracking-wider">Or</span>
                <div className="h-[1px] bg-border flex-1" />
            </div>

            <button
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full py-3 rounded-lg bg-background border border-border text-foreground font-medium hover:bg-accent hover:text-accent-foreground transition-all flex items-center justify-center gap-2"
            >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26-.19-.58z"
                    />
                    <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                </svg>
                Continue with Google
            </button>

            <div className="mt-6 text-center text-sm text-muted-foreground">
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <button
                    onClick={() => setIsLogin(!isLogin)}
                    className="text-primary hover:underline font-medium"
                >
                    {isLogin ? 'Sign Up' : 'Log In'}
                </button>
            </div>
        </motion.div>
    );
}
