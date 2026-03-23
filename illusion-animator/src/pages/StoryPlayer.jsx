import { useParams, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import LivingImage from '../components/story/LivingImage';
import ScrollReveal from '../components/story/ScrollReveal';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Settings, BookOpen, Volume2, VolumeX, Play, Pause, SkipForward, SkipBack, X, LogOut } from 'lucide-react';
import { useLocalStory } from '../hooks/useLocalStories';
import Loading from '../components/ui/Loading';

export default function StoryPlayer() {
    const { id } = useParams();
    const { story, loading } = useLocalStory(id);
    const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
    const [intensity, setIntensity] = useState(1.5);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentWordIndex, setCurrentWordIndex] = useState(-1);
    const [pendingPlayAfterJump, setPendingPlayAfterJump] = useState(false);
    const [autoPlayNextChapter, setAutoPlayNextChapter] = useState(() => {
        try {
            const saved = localStorage.getItem('storyplayer:autoPlayNextChapter');
            return saved === null ? true : saved === 'true';
        } catch {
            return true;
        }
    });
    const scrollRef = useRef(null);
    const audioRef = useRef(null);
    const wordRefs = useRef([]);

    const getFullMediaUrl = (url) => {
        if (!url) return null;
        if (url.startsWith('http://') || url.startsWith('https://')) return url;
        return `http://localhost:8000${url}`;
    };

    // Get current chapter and audio URL - only after story is loaded
    const chapters = story?.chapters || [];
    const currentChapter = chapters[currentChapterIndex] || {};
    const audioUrl = getFullMediaUrl(currentChapter.audio_url);
    
    // Split content into words for highlighting
    const words = currentChapter.content ? currentChapter.content.split(' ') : [];

    useEffect(() => {
        try {
            localStorage.setItem('storyplayer:autoPlayNextChapter', String(autoPlayNextChapter));
        } catch {
        }
    }, [autoPlayNextChapter]);

    // Handle audio playback when chapter changes
    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setIsPlaying(false);
            setCurrentWordIndex(-1);
        }
    }, [currentChapterIndex]);

    useEffect(() => {
        if (!pendingPlayAfterJump || !audioRef.current || !audioUrl) {
            return;
        }

        const playAfterJump = async () => {
            try {
                await audioRef.current.play();
                setIsPlaying(true);
            } catch (error) {
                console.error("Audio playback error:", error);
                setIsPlaying(false);
            } finally {
                setPendingPlayAfterJump(false);
            }
        };

        playAfterJump();
    }, [pendingPlayAfterJump, audioUrl, currentChapterIndex]);

    // Handle Time Update for Highlighting & Auto-scroll
    const handleTimeUpdate = () => {
        if (!audioRef.current || words.length === 0) return;
        
        const duration = audioRef.current.duration;
        const currentTime = audioRef.current.currentTime;
        
        if (duration > 0) {
            // Estimate current word based on simple linear interpolation
            // (Assuming constant speaking rate, which is an approximation)
            const progress = currentTime / duration;
            const index = Math.floor(progress * words.length);
            
            if (index !== currentWordIndex && index < words.length) {
                setCurrentWordIndex(index);
                
                // Auto-scroll logic
                const wordEl = wordRefs.current[index];
                if (wordEl && scrollRef.current) {
                    // Calculate relative position to keep it in the middle/upper third
                    const container = scrollRef.current;
                    const offsetTop = wordEl.offsetTop;
                    // Scroll so the active word is roughly 30% down the container
                    container.scrollTo({
                        top: offsetTop - (container.clientHeight * 0.3),
                        behavior: 'smooth'
                    });
                }
            }
        }
    };

    // Toggle audio playback
    const toggleAudio = async () => {
        if (!audioRef.current) return;

        if (!audioUrl) {
            const fallbackChapterIndex = chapters.findIndex((chapter) => Boolean(chapter?.audio_url));
            if (fallbackChapterIndex !== -1) {
                setPendingPlayAfterJump(true);
                setCurrentChapterIndex(fallbackChapterIndex);
            }
            return;
        }
        
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            try {
                await audioRef.current.play();
                setIsPlaying(true);
            } catch (error) {
                console.error("Audio playback error:", error);
                setIsPlaying(false);
            }
        }
    };

    // Handle audio ended
    const handleAudioEnded = () => {
        setIsPlaying(false);
        setCurrentWordIndex(words.length - 1); // Ensure last word is highlighted

        if (!autoPlayNextChapter) {
            return;
        }

        const nextChapterIndex = chapters.findIndex(
            (chapter, index) => index > currentChapterIndex && Boolean(chapter?.audio_url)
        );

        if (nextChapterIndex !== -1) {
            setPendingPlayAfterJump(true);
            setCurrentChapterIndex(nextChapterIndex);
        }
    };


    if (loading) {
        return (
            <div className="w-full h-screen bg-black flex items-center justify-center text-white">
                <div className="flex flex-col items-center gap-4">
                    <Loading size={150} />
                    <span className="text-sm font-light tracking-widest text-white/50">LOADING STORY...</span>
                </div>
            </div>
        );
    }

    if (!story) {
        return (
            <div className="w-full h-screen bg-black flex items-center justify-center text-white">
                <div className="text-center">
                    <h2 className="text-2xl font-serif mb-2">Story Not Found</h2>
                    <Link to="/library" className="text-sm text-white/50 hover:text-white underline">Return to Library</Link>
                </div>
            </div>
        );
    }

    // Fallback image if chapter doesn't have one, or story cover, or placeholder
    // Prepend backend URL if the image path is relative
    const getFullImageUrl = (url) => {
        if (!url) return "https://picsum.photos/seed/illusion/800/600";
        return getFullMediaUrl(url);
    };
    
    const imageSrc = getFullImageUrl(currentChapter.image_url || story.coverImage);

    return (
        <div className="w-full h-screen bg-black relative overflow-hidden flex flex-col font-sans text-white select-none">
            {/* Hidden Audio Element */}
            {audioUrl && (
                <audio 
                    ref={audioRef} 
                    src={audioUrl}
                    onEnded={handleAudioEnded}
                    onTimeUpdate={handleTimeUpdate}
                />
            )}
            
            <div className="absolute top-0 left-0 w-full p-6 z-50 flex justify-between items-start pointer-events-none">
                {/* Unified Chapter Header Component - Single Line Transparent */}
                <div className="pointer-events-auto flex items-center gap-6 select-none mix-blend-difference text-white">

                    {/* Chapter Label */}
                    <div className="flex items-center gap-6">
                        <span className="h-4 w-px bg-white/30" />
                        <span className="font-mono text-xs tracking-[0.2em] uppercase opacity-70">
                            Chapter {currentChapterIndex + 1}
                        </span>
                    </div>

                    {/* Title */}
                    <div className="flex items-center gap-6">
                        <span className="h-4 w-px bg-white/30" />
                        <h1 className="font-serif font-bold text-xl tracking-wide">
                            {currentChapter.title || story.title}
                        </h1>
                    </div>
                </div>

                {/* Settings Menu */}
                <div className="relative pointer-events-auto">
                    <button
                        onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                        className="bg-black/20 backdrop-blur-md p-3 rounded-full text-white/70 hover:text-white hover:bg-black/40 cursor-pointer border border-white/10 transition-colors"
                    >
                        {isSettingsOpen ? <X size={20} /> : <Settings size={20} />}
                    </button>

                    <AnimatePresence>
                        {isSettingsOpen && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                className="absolute right-0 top-full mt-2 w-48 bg-black/80 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden shadow-2xl origin-top-right flex flex-col"
                            >
                                <div className="p-2 space-y-1">
                                    <button
                                        onClick={() => setAutoPlayNextChapter((prev) => !prev)}
                                        className="w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors text-sm"
                                    >
                                        <span>Auto play next</span>
                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${autoPlayNextChapter ? 'bg-white text-black' : 'bg-white/10 text-white/60'}`}>
                                            {autoPlayNextChapter ? 'ON' : 'OFF'}
                                        </span>
                                    </button>
                                    <Link to="/library" className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors text-sm">
                                        <LogOut size={16} />
                                        <span>Exit Story</span>
                                    </Link>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Main Visual Layer (Illusion) */}
            <div className="absolute inset-0 z-0">
                <LivingImage
                    key={imageSrc} // Remount on source change to reset depth engine
                    src={imageSrc}
                    intensity={intensity}
                    className="w-full h-full object-cover"
                />

                {/* Vignette & Gradient Overlay for Text Readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none" />
                <div className="absolute inset-0 bg-black/20 pointer-events-none" />
            </div>

            {/* Content Layer */}
            <div className="relative z-10 flex-1 h-full pointer-events-none overflow-hidden">
                <div
                    ref={scrollRef}
                    className="w-full h-full overflow-y-auto pointer-events-auto px-6 md:px-20 lg:px-40 pb-64 pt-[40vh] custom-scrollbar"
                >
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentChapterIndex}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            className="max-w-2xl text-lg md:text-xl leading-relaxed text-white/90 font-light drop-shadow-md"
                        >
                            {/* Replaced ScrollReveal with Interactive Word Rendering */}
                            <div className="flex flex-wrap gap-1.5 leading-relaxed">
                                {words.map((word, index) => (
                                    <span
                                        key={index}
                                        ref={el => wordRefs.current[index] = el}
                                        className={`inline-block px-1.5 py-0.5 rounded-md transition-[background-color,color,box-shadow,opacity,filter,transform] duration-200 ease-linear will-change-transform ${
                                            index === currentWordIndex 
                                                ? 'relative z-20 bg-black/45 backdrop-blur-[2px] border border-white/30 text-white font-semibold scale-[1.03] shadow-[0_8px_20px_rgba(0,0,0,0.4)] [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]' 
                                                : index < currentWordIndex 
                                                    ? 'text-white/45 blur-[0.2px]' 
                                                    : 'text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.55)]'
                                        }`}
                                    >
                                        {word}
                                    </span>
                                ))}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            {/* Right Side Vertical Navigation */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 z-50 flex flex-col items-end gap-6 pr-6 pointer-events-auto">
                {chapters.map((chap, idx) => (
                    <button
                        key={idx}
                        onClick={() => setCurrentChapterIndex(idx)}
                        className="group flex items-center gap-4 relative pl-8 py-2"
                    >
                        {/* Title - Slides in from right (visually) */}
                        <span className={`text-sm font-medium tracking-wide text-white whitespace-nowrap opacity-0 translate-x-8 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 ease-out absolute right-14 origin-right`}>
                            {chap.title || `Chapter ${idx + 1}`}
                        </span>

                        {/* Line connector decoration (optional, adds to 'tech' feel) - visible on hover */}
                        <span className="h-[1px] w-0 group-hover:w-4 bg-white/50 absolute right-10 transition-all duration-300 delay-100" />

                        {/* Number Indicator */}
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border backdrop-blur-md transition-all duration-300 z-10 ${currentChapterIndex === idx
                            ? 'bg-white text-black border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                            : 'bg-black/20 text-white/40 border-white/10 group-hover:border-white/60 group-hover:text-white group-hover:bg-black/40'
                            }`}>
                            <span className="text-sm font-mono font-bold">{idx + 1}</span>
                        </div>
                    </button>
                ))}
            </div>

            {/* Bottom Controls */}
            <div className="absolute bottom-0 w-full z-50 px-8 py-8 pointer-events-auto flex justify-center">
                {/* Playback Controls - Centered */}
                <div className="flex items-center justify-center relative w-full max-w-4xl">
                    {/* Controls */}
                    <div className="flex gap-8 items-center bg-black/40 backdrop-blur-xl px-8 py-3 rounded-full border border-white/10 hover:border-white/20 transition-colors">
                        <button
                            disabled={currentChapterIndex === 0}
                            onClick={() => setCurrentChapterIndex(prev => Math.max(0, prev - 1))}
                            className="text-white/70 hover:text-white disabled:opacity-30 disabled:hover:text-white/70 transition-colors"
                        >
                            <SkipBack size={24} />
                        </button>
                        <button 
                            onClick={toggleAudio}
                            disabled={!audioUrl && !chapters.some((chapter) => Boolean(chapter?.audio_url))}
                            className={`transition-all ${(!audioUrl && !chapters.some((chapter) => Boolean(chapter?.audio_url))) ? 'text-white/30 cursor-not-allowed' : 'text-white hover:scale-110'}`}
                            title={(!audioUrl && !chapters.some((chapter) => Boolean(chapter?.audio_url))) ? 'No audio available' : isPlaying ? 'Pause' : 'Play'}
                        >
                            {isPlaying ? <Pause size={24} fill="white" /> : <Play size={24} fill="white" />}
                        </button>
                        <button
                            disabled={currentChapterIndex === chapters.length - 1}
                            onClick={() => setCurrentChapterIndex(prev => Math.min(chapters.length - 1, prev + 1))}
                            className="text-white/70 hover:text-white disabled:opacity-30 disabled:hover:text-white/70 transition-colors"
                        >
                            <SkipForward size={24} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
