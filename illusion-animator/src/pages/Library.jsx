import { motion, useScroll, useTransform } from 'framer-motion';
import StoryCard from '../components/story/StoryCard';
import LibraryToolbar from '../components/ui/LibraryToolbar';
import { useLocalStories } from '../hooks/useLocalStories';
import { useEffect, useRef, useState } from 'react';
import Loading from '../components/ui/Loading';

const SAVED_STORIES_KEY = 'saved_story_ids';

export default function Library() {
    const [activeTab, setActiveTab] = useState('Authors');
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState(null);
    const [columnCount, setColumnCount] = useState(1);
    const [savedStoryIds, setSavedStoryIds] = useState(() => {
        try {
            const raw = localStorage.getItem(SAVED_STORIES_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    });
    const { stories: localStories, loading: storiesLoading } = useLocalStories();
    const containerRef = useRef(null);
    const { scrollY } = useScroll();

    useEffect(() => {
        localStorage.setItem(SAVED_STORIES_KEY, JSON.stringify(savedStoryIds));
    }, [savedStoryIds]);

    useEffect(() => {
        const updateColumnCount = () => {
            const width = window.innerWidth;
            if (width >= 1280) {
                setColumnCount(4);
            } else if (width >= 1024) {
                setColumnCount(3);
            } else if (width >= 640) {
                setColumnCount(2);
            } else {
                setColumnCount(1);
            }
        };

        updateColumnCount();
        window.addEventListener('resize', updateColumnCount);
        return () => window.removeEventListener('resize', updateColumnCount);
    }, []);

    const toggleSavedStory = (storyId) => {
        setSavedStoryIds((prev) => {
            if (prev.includes(storyId)) {
                return prev.filter((id) => id !== storyId);
            }
            return [...prev, storyId];
        });
    };

    // Transform logo from top to center
    // When scrollY is 0, top is around 30%. When scrollY is 400, top is 50%.
    const logoY = useTransform(scrollY, [0, 400], ["30%", "50%"]);
    const logoScale = useTransform(scrollY, [0, 400], [1.2, 1]);
    const logoOpacity = useTransform(scrollY, [0, 200, 400], [0.15, 0.1, 0.08]);

    // Use backend stories only
    const stories = localStories || [];
    const availableTags = Array.from(
        new Set(
            stories
                .flatMap((story) => Array.isArray(story.tags) ? story.tags : [])
                .filter((tag) => typeof tag === 'string' && tag.trim().length > 0)
        )
    );

    const filteredStories = stories.filter((story) => {
        if (activeTab === 'Saved' && !savedStoryIds.includes(story.id)) {
            return false;
        }

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            const matchesTitle = story.title?.toLowerCase().includes(lowerSearch);
            const matchesAuthor = story.author?.toLowerCase().includes(lowerSearch);
            if (!matchesTitle && !matchesAuthor) return false;
        }

        if (activeFilter) {
            if (!story.tags || !story.tags.includes(activeFilter)) {
                return false;
            }
        }

        return true;
    });

    const columns = Array.from({ length: columnCount }, () => []);
    filteredStories.forEach((story, index) => {
        columns[index % columnCount].push(story);
    });

    return (
        <div ref={containerRef} className="min-h-screen bg-transparent text-white relative selection:bg-white/20">

            {/* Scrolling Background Logo */}
            <motion.div
                style={{
                    top: logoY,
                    scale: logoScale,
                    opacity: logoOpacity
                }}
                className="fixed left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0"
            >
                <img src="/Logo.svg" alt="" className="w-[80vw] max-w-[800px] h-auto invert" />
            </motion.div>

            {/* Subtle Gradient Background */}
            <div className="fixed inset-0 pointer-events-none z-[-1]">
                <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[120px]" />
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay"></div>
            </div>

            {/* Hero Spacer to push content below the splash screen */}
            <section className="h-[30vh] w-full pointer-events-none" />

            {/* Content Area */}
            <div className="relative z-10 p-4 md:p-8 pb-32 max-w-7xl mx-auto">
                <div className="sticky top-0 z-0 py-4 flex justify-center items-center gap-6">
                    <div className="flex items-center gap-4 md:gap-6 text-4xl md:text-5xl font-bold font-serif tracking-tighter">
                        <button
                            onClick={() => setActiveTab('Authors')}
                            className={`transition-all duration-300 ${activeTab === 'Authors' ? 'text-white opacity-100 scale-100' : 'text-white/20 opacity-40 scale-95 hover:opacity-100'}`}
                        >
                            Authors
                        </button>
                        <span className="text-white/10 font-light translate-y-[-2px]">/</span>
                        <button
                            onClick={() => setActiveTab('Community')}
                            className={`transition-all duration-300 ${activeTab === 'Community' ? 'text-white opacity-100 scale-100' : 'text-white/20 opacity-40 scale-95 hover:opacity-100'}`}
                        >
                            Community
                        </button>
                        <span className="text-white/10 font-light translate-y-[-2px]">/</span>
                        <button
                            onClick={() => setActiveTab('Saved')}
                            className={`transition-all duration-300 ${activeTab === 'Saved' ? 'text-white opacity-100 scale-100' : 'text-white/20 opacity-40 scale-95 hover:opacity-100'}`}
                        >
                            Saved
                        </button>
                    </div>
                </div>

                {/* Spacer to prevent cards from going under sticky tabs */}
                <div className="pt-20" />

                {storiesLoading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="flex flex-col items-center gap-4">
                            <Loading size={100} />
                            <span className="text-sm text-white/40">Loading stories...</span>
                        </div>
                    </div>
                ) : stories.length === 0 ? (
                    <div className="flex items-center justify-center h-40">
                        <span className="text-sm text-white/40">No stories found in backend storage.</span>
                    </div>
                ) : (
                    <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-start">
                        {columns.map((columnStories, columnIndex) => (
                            <div key={`column-${columnIndex}`} className="flex flex-col gap-6">
                                {columnStories.map((story) => (
                                    <motion.div
                                        key={story.id}
                                        layout
                                        initial={{ opacity: 0, y: 30 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.1, duration: 0.6, ease: "easeOut" }}
                                    >
                                        <StoryCard
                                            story={story}
                                            isSaved={savedStoryIds.includes(story.id)}
                                            onToggleSave={toggleSavedStory}
                                        />
                                    </motion.div>
                                ))}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <LibraryToolbar
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                activeFilter={activeFilter}
                setActiveFilter={setActiveFilter}
                availableTags={availableTags}
            />
        </div>
    );
}
