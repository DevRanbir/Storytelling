import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import lottie from 'lottie-web';

export default function Landing() {
    const { currentUser } = useAuth();
    const animationRef = useRef(null);

    useEffect(() => {
        if (!animationRef.current) {
            return;
        }

        const animation = lottie.loadAnimation({
            container: animationRef.current,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            path: '/create web.json',
            rendererSettings: {
                preserveAspectRatio: 'xMidYMid meet',
            },
        });

        return () => {
            animation.destroy();
        };
    }, []);

    return (
        <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
            <div className="absolute inset-0 z-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-sidebar-accent via-background to-background"></div>
            <div className="absolute -top-24 -left-16 z-0 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute -bottom-24 -right-10 z-0 h-72 w-72 rounded-full bg-accent/30 blur-3xl" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative z-10 min-h-screen flex items-center justify-center px-6 py-12"
            >
                <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                    <div className="text-center lg:text-left">
                        <span className="inline-flex items-center rounded-full border border-border/70 bg-sidebar/60 px-3 py-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                            Create • Voice • Visualize
                        </span>

                        <h1 className="mt-5 text-6xl md:text-8xl font-serif font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground via-primary to-sidebar-accent-foreground">
                            StoryMotion
                        </h1>

                        <p className="mt-5 text-xl md:text-2xl text-muted-foreground leading-relaxed max-w-2xl">
                            Stories that move, speak, and respond to your imagination.
                        </p>

                        <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed">
                            StoryMotion is an AI-powered storytelling studio where you can generate cinematic tales,
                            dynamic visuals, and voice narration in one playful creative flow. Start from an idea,
                            and watch it become an interactive story world.
                        </p>

                        <div className="mt-8 flex flex-wrap gap-4 justify-center lg:justify-start">
                            {currentUser ? (
                                <Link
                                    to="/library"
                                    className="px-8 py-4 rounded-full bg-primary text-primary-foreground text-lg font-medium hover:bg-primary/90 transition-all shadow-lg hover:shadow-xl ring-1 ring-primary/30"
                                >
                                    Explore Library
                                </Link>
                            ) : (
                                <Link
                                    to="/auth"
                                    className="px-8 py-4 rounded-full bg-primary text-primary-foreground text-lg font-medium hover:bg-primary/90 transition-all shadow-lg hover:shadow-xl ring-1 ring-primary/30"
                                >
                                    Start Creating
                                </Link>
                            )}
                            <Link
                                to={currentUser ? '/library' : '/auth'}
                                className="px-8 py-4 rounded-full border border-border bg-sidebar/80 text-foreground text-lg font-medium hover:bg-accent hover:text-accent-foreground transition-all"
                            >
                                {currentUser ? 'Create a Story' : 'See How It Works'}
                            </Link>
                        </div>

                        <div className="mt-8 grid sm:grid-cols-3 gap-3 text-sm">
                            <div className="rounded-xl border border-border bg-sidebar/70 px-4 py-3 shadow-md shadow-primary/10">AI Story Generation</div>
                            <div className="rounded-xl border border-border bg-sidebar/70 px-4 py-3 shadow-md shadow-accent/20">Character Voices</div>
                            <div className="rounded-xl border border-border bg-sidebar/70 px-4 py-3 shadow-md shadow-primary/10">Scene-by-Scene Visuals</div>
                        </div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.7 }}
                        className="bg-sidebar/85 border border-border rounded-2xl shadow-2xl p-4 md:p-6 min-h-[360px] md:min-h-[520px] flex items-center justify-center ring-1 ring-primary/20"
                    >
                        <div ref={animationRef} className="w-full h-full max-w-[560px]" aria-label="StoryMotion animation" />
                    </motion.div>
                </div>
            </motion.div>
        </div>
    );
}
