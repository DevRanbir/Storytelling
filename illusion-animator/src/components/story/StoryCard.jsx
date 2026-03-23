import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Share2, Bookmark } from 'lucide-react';
import { Tilt } from '../core/tilt';

export default function StoryCard({ story, isSaved = false, onToggleSave }) {
    const [isHovered, setIsHovered] = useState(false);
    const [isClicked, setIsClicked] = useState(false);
    const [imageError, setImageError] = useState(false);
    const isOpen = isClicked || isHovered;

    const imageVariants = {
        collapsed: { scale: 1 },
        expanded: { scale: 1.05 },
    };

    const transition = {
        type: 'spring',
        stiffness: 400,
        damping: 30,
    };

    const firstName = story.author ? story.author.split(' ')[0] : 'Unknown';

    const handleShare = async (e) => {
        e.stopPropagation();
        const shareUrl = `${window.location.origin}/story/${story.id}`;

        try {
            if (navigator.share) {
                await navigator.share({
                    title: story.title,
                    text: `Check out this story: ${story.title}`,
                    url: shareUrl,
                });
                return;
            }

            if (navigator.clipboard) {
                await navigator.clipboard.writeText(shareUrl);
                alert('Story link copied to clipboard');
            }
        } catch (error) {
            console.error('Share failed:', error);
        }
    };

    const handleSave = (e) => {
        e.stopPropagation();
        if (onToggleSave) {
            onToggleSave(story.id);
        }
    };
    
    // Convert relative URLs to absolute for local backend
    const getFullImageUrl = (url) => {
        if (!url) return null;
        if (url.startsWith('http')) return url;
        return `http://localhost:8000${url}`;
    };

    const coverImageUrl = getFullImageUrl(story.coverImage);

    return (
        <motion.div
            layout
            className='mb-6 break-inside-avoid'
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <Tilt rotationFactor={6} isRevese className="relative w-full rounded-2xl bg-zinc-900 border border-white/5 shadow-2xl group overflow-hidden mb-3">
                <div
                    onClick={() => setIsClicked(!isClicked)}
                    className="w-full cursor-pointer relative overflow-hidden"
                >
                    {coverImageUrl && !imageError ? (
                        <motion.img
                            src={coverImageUrl}
                            alt={story.title}
                            className='w-full h-auto object-cover block shadow-inner'
                            animate={isOpen ? 'expanded' : 'collapsed'}
                            variants={imageVariants}
                            transition={transition}
                            onError={() => setImageError(true)}
                        />
                    ) : (
                        <motion.div
                            className={`w-full ${story.coverColor || "bg-zinc-800"}`}
                            style={{ aspectRatio: story.aspectRatio || '3/4' }}
                            animate={isOpen ? 'expanded' : 'collapsed'}
                            variants={imageVariants}
                            transition={transition}
                        />
                    )}

                    {/* Minimal indicator when collapsed */}
                    <AnimatePresence>
                        {!isOpen && (
                            <motion.div
                                key="collapsed-ui"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute bottom-4 right-4 z-10"
                            >
                                <div className="h-0.5 w-6 bg-white/40 rounded-full shadow-lg"></div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Tags / Genres on Hover */}
                    <AnimatePresence>
                        {isOpen && story.tags && story.tags.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                transition={{ duration: 0.2 }}
                                className="absolute top-4 left-4 z-20 flex flex-wrap gap-2 pointer-events-none"
                            >
                                {story.tags.map((tag, index) => (
                                    <span
                                        key={index}
                                        className="px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider text-white bg-black/40 backdrop-blur-md border border-white/10 rounded-md shadow-sm"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Subtle vignette rather than full overlay */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: isOpen ? 0.3 : 0 }}
                        className="absolute inset-0 bg-black pointer-events-none z-10"
                    />

                    {/* Floating Button inside Image area */}
                    <AnimatePresence>
                        {isOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="absolute inset-x-0 bottom-6 flex justify-center z-20"
                            >
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={handleShare}
                                        className="h-10 w-10 rounded-full bg-white/10 backdrop-blur-md hover:bg-white text-white hover:text-black flex items-center justify-center transition-all border border-white/20 hover:border-white shadow-2xl"
                                        title="Share"
                                    >
                                        <Share2 className="h-4 w-4" />
                                    </button>

                                    <Link
                                        to={`/story/${story.id}`}
                                        onClick={(e) => e.stopPropagation()}
                                        className='px-5 py-2 rounded-full bg-white/10 backdrop-blur-md hover:bg-white text-white hover:text-black flex items-center justify-center transition-all text-sm font-medium gap-2 border border-white/20 hover:border-white shadow-2xl'
                                    >
                                        Start Story <ArrowUpRight className="h-4 w-4" />
                                    </Link>

                                    <button
                                        onClick={handleSave}
                                        className={`h-10 w-10 rounded-full backdrop-blur-md flex items-center justify-center transition-all border shadow-2xl ${isSaved
                                            ? 'bg-white text-black border-white'
                                            : 'bg-white/10 text-white hover:bg-white hover:text-black border-white/20 hover:border-white'
                                            }`}
                                        title={isSaved ? 'Saved' : 'Save'}
                                    >
                                        <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </Tilt>

            {/* Info Area Below Card */}
            <div className="px-1.5 pointer-events-auto">
                <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-white/90 tracking-tight">{firstName}</span>
                    <span className="text-[11px] font-medium text-white/40 uppercase tracking-widest truncate">/ {story.title}</span>
                </div>

                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="overflow-hidden"
                        >
                            <p className='text-white/40 text-[11px] leading-relaxed mt-2 mb-1 font-light line-clamp-2'>
                                {story.description}
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}
