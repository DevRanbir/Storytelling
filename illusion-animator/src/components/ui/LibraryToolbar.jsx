import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '../../lib/utils';
import useClickOutside from '../../hooks/useClickOutside';
import { useAuth } from '../../context/AuthContext';
import { Search, Filter, Sparkles, User, X, LayoutGrid, Wand2 } from 'lucide-react';

const transition = {
    type: 'spring',
    bounce: 0.15,
    duration: 0.5,
};

export default function LibraryToolbar({ searchTerm, setSearchTerm, activeFilter, setActiveFilter, availableTags = [] }) {
    const [active, setActive] = useState(null);
    const ref = useRef(null);
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();

    useClickOutside(ref, () => {
        setActive(null);
    });

    const tagsToRender = availableTags.length > 0
        ? availableTags
        : ['Adventure', 'Drama'];

    const ITEMS = [
        {
            id: 'search',
            icon: <Search className='h-4 w-4' />,
            label: 'Search',
            content: (
                <div className="flex items-center w-full px-2">
                    <Search className='h-4 w-4 text-white/40 mr-3 shrink-0' />
                    <input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                        placeholder="Search..."
                        className="bg-transparent border-none outline-none text-sm text-white w-full placeholder:text-white/20 h-full"
                    />
                </div>
            )
        },
        {
            id: 'filter',
            icon: <Filter className='h-4 w-4' />,
            label: 'Filter',
            content: (
                <div className="flex items-center gap-2 px-2 overflow-x-auto overflow-y-hidden no-scrollbar mask-gradient scroll-smooth">
                    <span className="text-xs text-white/40 uppercase tracking-widest mr-2 shrink-0">Genre:</span>
                    {tagsToRender.map(tag => (
                        <button
                            key={tag}
                            onClick={() => setActiveFilter(activeFilter === tag ? null : tag)}
                            className={`px-2 py-1 rounded-md text-[10px] whitespace-nowrap transition-colors ${activeFilter === tag
                                ? 'bg-white text-black font-bold'
                                : 'bg-white/10 hover:bg-white/20 text-white'
                                }`}
                        >
                            {tag}
                        </button>
                    ))}
                </div>
            )
        },
        {
            id: 'profile',
            icon: currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt="Profile" className="h-7 w-7 rounded-full object-cover border border-white/10" />
            ) : (
                <User className='h-5 w-5' />
            ),
            label: 'Profile',
            content: (
                <div className="flex items-center w-full px-1 justify-between gap-4">
                    <div className="flex items-center gap-3 overflow-hidden">
                        {currentUser?.photoURL ? (
                            <img src={currentUser.photoURL} alt="Profile" className="h-9 w-9 rounded-full object-cover border border-white/10 shadow-sm shrink-0" />
                        ) : (
                            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs text-white font-bold border border-white/10 shadow-sm shrink-0">
                                {currentUser ? (currentUser.displayName ? currentUser.displayName[0].toUpperCase() : currentUser.email[0].toUpperCase()) : 'G'}
                            </div>
                        )}
                        <div className="flex flex-col min-w-0">
                            <span className="text-sm font-semibold text-white truncate">
                                {currentUser ? (currentUser.displayName || currentUser.email.split('@')[0]) : 'Guest User'}
                            </span>
                            {currentUser && currentUser.displayName && (
                                <span className="text-[10px] text-white/40 truncate">
                                    {currentUser.email}
                                </span>
                            )}
                        </div>
                    </div>

                    {currentUser ? (
                        <button
                            onClick={logout}
                            className="h-8 px-4 rounded-full bg-white/5 hover:bg-red-500/10 text-white/60 hover:text-red-400 border border-white/5 hover:border-red-500/20 transition-all text-xs font-medium whitespace-nowrap"
                        >
                            Sign Out
                        </button>
                    ) : (
                        <button
                            onClick={() => navigate('/auth')}
                            className="h-8 px-4 rounded-full bg-white text-black hover:bg-white/90 transition-all text-xs font-bold whitespace-nowrap"
                        >
                            Log In
                        </button>
                    )}
                </div>
            )
        }
    ];

    return (
        <div className='fixed bottom-10 left-0 right-0 z-50 flex flex-col items-center justify-end pointer-events-none'>

            {/* Center: Dynamic Inline Dock */}
            <MotionConfig transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}>
                <div className="pointer-events-auto" ref={ref}>
                    <motion.div
                        layout
                        className={cn(
                            "bg-black/60 backdrop-blur-xl border border-white/5 shadow-2xl relative overflow-hidden flex items-center",
                            active ? "rounded-[2rem] p-2" : "rounded-full px-5 py-3"
                        )}
                    >
                        <AnimatePresence mode="popLayout" initial={false}>
                            {active ? (
                                <motion.div
                                    key="content"
                                    initial={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
                                    animate={{ width: 420, opacity: 1, scale: 1, filter: "blur(0px)" }}
                                    exit={{ width: 60, opacity: 0, scale: 0.9, filter: "blur(4px)" }}
                                    className="h-14 flex items-center relative"
                                >
                                    {/* Render Active Content */}
                                    <div className="w-full h-full flex items-center pl-3 pr-12">
                                        {ITEMS.find(i => i.id === active)?.content}
                                    </div>

                                    {/* Close Button */}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setActive(null); }}
                                        className="absolute right-2 p-2 rounded-full hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="toolbar"
                                    initial={{ opacity: 0, filter: "blur(4px)" }}
                                    animate={{ opacity: 1, filter: "blur(0px)" }}
                                    exit={{ opacity: 0, filter: "blur(4px)", position: 'absolute' }}
                                    className="flex items-center gap-6"
                                >
                                    {/* Tools Section */}
                                    <div className="flex items-center gap-2">
                                        <Link
                                            to="/generate/id_010255664355"
                                            className="h-10 w-10 rounded-full flex items-center justify-center text-white/60 hover:text-pink-400 hover:bg-white/10 transition-all hover:scale-110 active:scale-95"
                                            title="Generate Story"
                                        >
                                            <Wand2 className="h-5 w-5" />
                                        </Link>
                                        {ITEMS.map((item) => (
                                            <button
                                                key={item.id}
                                                onClick={() => setActive(item.id)}
                                                className="h-10 w-10 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all hover:scale-110 active:scale-95"
                                                title={item.label}
                                            >
                                                <div className="scale-110">
                                                    {item.icon}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </div>
            </MotionConfig>
        </div>
    );
}
