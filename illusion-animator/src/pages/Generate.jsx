
import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, Bot, Check, ChevronDown, Paperclip, ArrowLeft, MessageSquarePlus, Search, Image as ImageIcon, LayoutGrid, FolderOpen, MoreHorizontal, User, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useParams, Link, useNavigate } from "react-router-dom";
import { cn } from "../lib/utils";
import { useAuth } from "../context/AuthContext";
import { useData } from "../hooks/useDatabase";
import { useLocalStories } from "../hooks/useLocalStories";
import { database } from "../firebase";
import { ref, push, set, serverTimestamp, remove } from "firebase/database";
import { api } from "../api";
import Loading from "../components/ui/Loading";

// --- Sidebar Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={cn(
            "flex items-center gap-3 w-full px-3 py-2 text-sm rounded-lg transition-colors",
            active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
        )}
    >
        <Icon className="h-4 w-4" />
        <span className="truncate">{label}</span>
    </button>
);

const HistoryGroup = ({ title, items }) => (
    <div className="mb-6">
        <h3 className="px-3 text-xs font-medium text-white/40 mb-2">{title}</h3>
        <div className="space-y-0.5">
            {items.map((item, i) => (
                <button
                    key={i}
                    className="flex items-center w-full px-3 py-2 text-sm text-left truncate rounded-lg text-white/80 hover:bg-white/5 transition-colors"
                >
                    {item}
                </button>
            ))}
        </div>
    </div>
);

// --- Mock Components/Hooks to replace imports ---

function Button({ className, variant, children, ...props }) {
    const baseStyles = "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";
    const variants = {
        ghost: "hover:bg-accent hover:text-accent-foreground",
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
    };
    return (
        <button className={cn(baseStyles, variants[variant || "default"], className)} {...props}>
            {children}
        </button>
    );
}

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
    return (
        <textarea
            className={cn(
                "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                className
            )}
            ref={ref}
            {...props}
        />
    );
});
Textarea.displayName = "Textarea";

function useAutoResizeTextarea({ minHeight, maxHeight }) {
    const textareaRef = useRef(null);

    const adjustHeight = (reset) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        if (reset) {
            textarea.style.height = `${minHeight}px`;
            return;
        }

        textarea.style.height = `${minHeight}px`;
        const newHeight = Math.min(textarea.scrollHeight, maxHeight);
        textarea.style.height = `${newHeight}px`;
    };

    useEffect(() => {
        adjustHeight();
    }, []);

    return { textareaRef, adjustHeight };
}

// Simple Dropdown (Simplified for this file)
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";

const DropdownMenu = DropdownPrimitive.Root;
const DropdownMenuTrigger = DropdownPrimitive.Trigger;
const DropdownMenuContent = React.forwardRef(({ className, sideOffset = 4, ...props }, ref) => (
    <DropdownPrimitive.Portal>
        <DropdownPrimitive.Content
            ref={ref}
            sideOffset={sideOffset}
            className={cn(
                "z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md relative",
                className
            )}
            {...props}
        />
    </DropdownPrimitive.Portal>
));
DropdownMenuContent.displayName = DropdownPrimitive.Content.displayName;

const DropdownMenuItem = React.forwardRef(({ className, inset, ...props }, ref) => (
    <DropdownPrimitive.Item
        ref={ref}
        className={cn(
            "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer",
            inset && "pl-8",
            className
        )}
        {...props}
    />
));
DropdownMenuItem.displayName = DropdownPrimitive.Item.displayName;


// Icons
const Anthropic = ({ className }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M13.827 3.52h3.603L24 20h-3.603l-6.57-16.48zm-7.258 0h3.767L16.906 20h-3.674l-1.343-3.461H5.017l-1.344 3.46H0L6.57 3.522zm4.132 9.959L8.453 7.687 6.205 13.48H10.7z" />
    </svg>
);
const AnthropicDark = Anthropic;

const OPENAI_SVG = (
    <div>
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.0462 6.0462 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729ZM10.5854 2.1585a4.0453 4.0453 0 0 1 2.3765.7726l-3.9502 2.2798-1.5238-2.6105a4.0358 4.0358 0 0 1 3.0975-.4419Zm-6.7025 8.955a4.0358 4.0358 0 0 1 .5347-3.487l3.9502 2.2799v3.0428l-3.955-2.2847a4.0358 4.0358 0 0 1-.5299-3.551Zm9.673 8.3564a4.0501 4.0501 0 0 1-2.9213 1.0538 4.0549 4.0549 0 0 1-.6347-.0477l1.5238-2.6105 3.9502 2.2799a4.0501 4.0501 0 0 1-1.918 1.3245Zm5.6192-3.1384a4.0501 4.0501 0 0 1-2.5815 1.5583l-1.5238-2.6105 1.5238-2.6105 2.5815 1.4915a4.0549 4.0549 0 0 1 0 2.1712Zm-2.0213-9.5606-3.9503 2.2798-1.5238-2.6105 2.5815-1.4915a4.0549 4.0549 0 0 1 2.8926 1.8222ZM5.9024 16.9404l1.5238 2.6105-2.5815 1.4915a4.0549 4.0549 0 0 1-2.0499-1.2863 4.0501 4.0501 0 0 1-.5316-2.529l3.6392-2.2867ZM12 13.9103l-1.8973-1.0952V10.627l1.8973 1.0924 1.8973-1.0924v2.1905L12 13.9103Z"></path></svg>
    </div>
);

// --- Main Component ---

export default function AI_Prompt() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [value, setValue] = useState("");
    // --- Firebase Hooks ---
    // 1. Messages for current chat
    const { data: messagesData, pushValue: pushMessage } = useData(id ? `chats/${id}/messages` : null);

    // 2. User's Chat History
    const { data: userChatsData } = useData(currentUser ? `users/${currentUser.uid}/chats` : null);

    // Transform messages object to array
    const messages = messagesData ? Object.values(messagesData) : [];
    const hasMessages = messages.length > 0;
    const [storyJobs, setStoryJobs] = useState([]);
    const [activeView, setActiveView] = useState("chat");
    const [showChatSearch, setShowChatSearch] = useState(false);
    const [chatSearchQuery, setChatSearchQuery] = useState("");
    const [storyLibrary, setStoryLibrary] = useState([]);
    const [storyLibraryLoading, setStoryLibraryLoading] = useState(false);

    const { stories: localStories } = useLocalStories();

    const [selectedModel, setSelectedModel] = useState("illusionAi");
    const normalizedValue = value.trimStart().toLowerCase();
    const showGenerateSuggestion = normalizedValue === "/" || normalizedValue.startsWith("/g");
    const isStoryGenerating = storyJobs.some((job) => job.status !== "completed" && job.status !== "error");

    const toAbsoluteUrl = (url) => {
        if (!url) return null;
        if (url.startsWith("http")) return url;
        return `http://localhost:8000${url}`;
    };

    const storyGeneratedItems = storyJobs.flatMap((job) => {
        const items = [];

        (job.output?.chapters || []).forEach((chapter) => {
            if (chapter.image_url) {
                items.push({
                    key: `${job.job_id}-img-${chapter.chapter_index}`,
                    type: "image",
                    chapter: chapter.chapter_index + 1,
                    src: toAbsoluteUrl(chapter.image_url),
                    message: `img Generating image for chapter ${chapter.chapter_index + 1} completed`,
                });
            }

            if (chapter.audio_url) {
                items.push({
                    key: `${job.job_id}-audio-${chapter.chapter_index}`,
                    type: "audio",
                    chapter: chapter.chapter_index + 1,
                    src: toAbsoluteUrl(chapter.audio_url),
                    message: `audio Generating audio for chapter ${chapter.chapter_index + 1} completed`,
                });
            }
        });

        if (job.status !== "completed" && job.status !== "error") {
            items.push({
                key: `${job.job_id}-loading`,
                type: "loading",
            });
        }

        return items;
    });

    const latestStoryJob = storyJobs[0] || null;

    const audioByStory = storyLibrary
        .map((story) => ({
            key: `${story.id}-audio-group`,
            storyId: story.id,
            storyTitle: story.title,
            chapters: (story.chapters || [])
                .filter((chapter) => chapter.audio_url)
                .map((chapter) => ({
                    chapter: chapter.chapter_index + 1,
                    title: chapter.title,
                    src: toAbsoluteUrl(chapter.audio_url),
                })),
        }))
        .filter((story) => story.chapters.length > 0);

    const storiesWithChapters = storyLibrary
        .map((story) => ({
            key: `${story.id}-story-group`,
            storyId: story.id,
            storyTitle: story.title,
            chapters: (story.chapters || [])
                .filter((chapter) => chapter.content?.trim() || chapter.image_url)
                .map((chapter) => ({
                    chapter: chapter.chapter_index + 1,
                    title: chapter.title,
                    content: chapter.content,
                    image: chapter.image_url ? toAbsoluteUrl(chapter.image_url) : null,
                })),
        }))
        .filter((story) => story.chapters.length > 0);

    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: hasMessages ? 72 : 200,
        maxHeight: 300,
    });

    useEffect(() => {
        adjustHeight();
    }, [hasMessages]);

    useEffect(() => {
        setStoryJobs([]);
    }, [id]);

    useEffect(() => {
        const activeJobs = storyJobs.filter((job) => job.status !== "completed" && job.status !== "error");
        if (activeJobs.length === 0) return;

        const interval = setInterval(async () => {
            const updates = await Promise.all(
                activeJobs.map(async (job) => {
                    try {
                        const latest = await api.getStoryJobStatus(job.job_id);
                        return latest;
                    } catch {
                        return job;
                    }
                })
            );

            setStoryJobs((prev) => {
                return prev.map((existing) => {
                    const next = updates.find((u) => u.job_id === existing.job_id);
                    return next || existing;
                });
            });
        }, 2000);

        return () => clearInterval(interval);
    }, [storyJobs]);

    useEffect(() => {
        if (activeView !== "audio" && activeView !== "stories") return;
        if (!localStories.length) {
            setStoryLibrary([]);
            return;
        }

        let cancelled = false;

        const fetchAllStories = async () => {
            setStoryLibraryLoading(true);
            try {
                const storyDetails = await Promise.all(
                    localStories.map(async (story) => {
                        try {
                            return await api.getStory(story.id);
                        } catch {
                            return null;
                        }
                    })
                );

                if (!cancelled) {
                    setStoryLibrary(storyDetails.filter(Boolean));
                }
            } finally {
                if (!cancelled) {
                    setStoryLibraryLoading(false);
                }
            }
        };

        fetchAllStories();

        return () => {
            cancelled = true;
        };
    }, [activeView, localStories]);

    // Transform chats object to array, sorted by timestamp desc
    const userChats = userChatsData ? Object.entries(userChatsData).map(([key, val]) => ({ id: key, ...val })).sort((a, b) => b.timestamp - a.timestamp) : [];
    const filteredUserChats = userChats.filter((chat) => {
        const query = chatSearchQuery.trim().toLowerCase();
        if (!query) return true;

        const title = (chat.title || "Untitled Chat").toLowerCase();
        const lastMessage = (chat.lastMessage || "").toLowerCase();
        return title.includes(query) || lastMessage.includes(query);
    });

    // --- Handlers ---

    const handleNewChat = async () => {
        // Generate new key
        const newChatRef = push(ref(database, 'chats')); // Just to get a key
        setStoryJobs([]);
        setValue("");
        setActiveView("chat");
        navigate(`/generate/${newChatRef.key}`);
    };

    const handleSendMessage = async () => {
        if (!value.trim()) return;

        setActiveView("chat");

        const text = value.trim();
        setValue("");
        adjustHeight(true); // reset height

        let currentChatId = id;

        if (!currentChatId) {
            // Create a new chat if we don't have one
            try {
                const newChatRef = push(ref(database, 'chats'));
                currentChatId = newChatRef.key;

                // We need to set the ID immediately so subsequent actions use it
                // Navigation will happen after data push to prevent jitter
            } catch (error) {
                console.error("Error creating chat:", error);
                return;
            }
        }

        // 1. Push User Message
        // If we have an ID from hook, use it, otherwise manually push to new ID
        if (id) {
            await pushMessage({
                role: 'user',
                content: text,
            });
        } else {
            const messagesRef = ref(database, `chats/${currentChatId}/messages`);
            await push(messagesRef, {
                role: 'user',
                content: text,
            });
        }

        // 2. Update metadata for sidebar
        if (currentUser) {
            const chatMetaRef = ref(database, `users/${currentUser.uid}/chats/${currentChatId}`);
            // We only set title if it's the first message (or new chat)
            const title = (!id || messages.length === 0) ? text.slice(0, 30) + (text.length > 30 ? "..." : "") : undefined;

            const updateData = {
                lastMessage: text.slice(0, 50),
                timestamp: serverTimestamp(),
                ...(title && { title })
            };
            // Use update to simpler merge behavior if possible, but set with merge is ok for now given previous code
            // Actually, for a completely NEW chat, set is fine.
            await set(chatMetaRef, updateData /*, { merge: true } - manual merge logic handled by keeping what we neeed */);

            // If we just created a new chat, we must navigate to it now
            if (!id && currentChatId) {
                navigate(`/generate/${currentChatId}`);
                // Force a small delay or manual state update might be needed if navigation doesn't instantly re-mount/refetch
                // But react-router usually handles this well.
            }
        }

        // 3. Mock AI Response
        // 3. AI Response
        try {
            if (text.toLowerCase().startsWith("/generate") || text.toLowerCase().startsWith("/story")) {
                // Story Generation Mode
                const topic = text
                    .replace(/^\/generate\b/i, "")
                    .replace(/^\/story\b/i, "")
                    .trim();

                if (!topic) {
                    const targetChatId = currentChatId;
                    const responseRef = ref(database, `chats/${targetChatId}/messages`);
                    await push(responseRef, {
                        role: 'assistant',
                        content: 'Use `/generate <your story topic>` to create a story.\nExample: `/generate Christmas Grinch where we see the victory of The Grinch`',
                    });
                    return;
                }

                const response = await api.generateStory(topic, currentUser ? currentUser.uid : "guest");

                setStoryJobs((prev) => {
                    if (prev.some((job) => job.job_id === response.job_id)) return prev;
                    return [
                        {
                            job_id: response.job_id,
                            status: "processing",
                            logs: [{ time: new Date().toISOString(), message: `Story generation started for: ${topic}` }],
                            progress: {
                                chapters_total: 0,
                                chapters_processed: 0,
                                audio_created: 0,
                                images_created: 0,
                                story_saved: false,
                            },
                            output: {
                                story_title: null,
                                story_id: null,
                                story_file: null,
                                storage_dir: null,
                                audio_files: [],
                                image_files: [],
                                chapters: [],
                            },
                        },
                        ...prev,
                    ];
                });
            } else {
                // Chat Mode
                // Convert messages to Gemini history format
                const history = messages.map(m => ({
                    role: m.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: m.content }]
                }));

                // Get AI response from backend
                const aiResponseText = await api.chat(history, text); // Send simple text as message, backend handles structure

                const targetChatId = currentChatId;
                const responseRef = ref(database, `chats/${targetChatId}/messages`);
                await push(responseRef, {
                    role: 'assistant',
                    content: (aiResponseText || "⚠️ Empty AI response. Please try again.").trim(),
                });
            }
        } catch (error) {
            console.error("AI Error:", error);
            const targetChatId = currentChatId;
            const responseRef = ref(database, `chats/${targetChatId}/messages`);
            await push(responseRef, {
                role: 'assistant',
                content: "⚠️ Error connecting to AI. Please ensure the backend is running.",
            });
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Tab" && showGenerateSuggestion) {
            e.preventDefault();
            setValue("/generate ");
            adjustHeight();
            return;
        }

        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const applyGenerateSuggestion = () => {
        setValue("/generate ");
        requestAnimationFrame(() => {
            textareaRef.current?.focus();
            adjustHeight();
        });
    };

    const handleDeleteChat = async (e, chatId) => {
        e.preventDefault();
        e.stopPropagation();
        if (!currentUser) return;

        try {
            await remove(ref(database, `users/${currentUser.uid}/chats/${chatId}`));
            await remove(ref(database, `chats/${chatId}`));
            if (id === chatId) {
                handleNewChat();
            }
        } catch (error) {
            console.error("Failed to delete chat:", error);
        }
    };

    // Auto-scroll to bottom of messages
    const messagesEndRef = useRef(null);
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, storyJobs]);

    const AI_MODELS = [
        "illusionAi"
    ];

    const MODEL_ICONS = {
        "GPT-5-mini": OPENAI_SVG,
        "illusionAi": (
            <svg height="1em" style={{ flex: "none", lineHeight: "1" }} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="lobe-icons-gemini-fill" x1="0%" x2="68.73%" y1="100%" y2="30.395%">
                        <stop offset="0%" stopColor="#1C7DFF" />
                        <stop offset="52.021%" stopColor="#1C69FF" />
                        <stop offset="100%" stopColor="#F0DCD6" />
                    </linearGradient>
                </defs>
                <path d="M12 24A14.304 14.304 0 000 12 14.304 14.304 0 0012 0a14.305 14.305 0 0012 12 14.305 14.305 0 00-12 12" fill="url(#lobe-icons-gemini-fill)" fillRule="nonzero" />
            </svg>
        ),
        "Claude 4.5 Sonnet": (
            <div>
                <svg className="block dark:hidden" fill="currentColor" style={{ flex: "none", lineHeight: "1" }} viewBox="0 0 24 24" width="1em" xmlns="http://www.w3.org/2000/svg">
                    <path d="M13.827 3.52h3.603L24 20h-3.603l-6.57-16.48zm-7.258 0h3.767L16.906 20h-3.674l-1.343-3.461H5.017l-1.344 3.46H0L6.57 3.522zm4.132 9.959L8.453 7.687 6.205 13.48H10.7z" />
                </svg>
            </div>
        ),
        "GPT-5-1 Mini": OPENAI_SVG,
        "GPT-5-1": OPENAI_SVG,
    };

    return (
        <div className="flex flex-row-reverse h-screen bg-transparent text-white overflow-hidden relative selection:bg-white/20">
            {/* Subtle Background */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[120px]" />
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay"></div>
            </div>
            {/* Sidebar */}
            {/* Sidebar */}
            <div className="w-[260px] bg-transparent flex-shrink-0 flex flex-col border-l border-white/5 z-10 relative">
                <div className="p-3 space-y-1">
                    <SidebarItem icon={MessageSquarePlus} label="New chat" onClick={handleNewChat} active={!id} />
                    <SidebarItem icon={Search} label="Search chats" onClick={() => setShowChatSearch((prev) => !prev)} active={showChatSearch} />
                    {showChatSearch && (
                        <input
                            type="text"
                            value={chatSearchQuery}
                            onChange={(e) => setChatSearchQuery(e.target.value)}
                            placeholder="Search by title or message"
                            className="w-full px-3 py-2 text-xs rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/20"
                        />
                    )}
                </div>

                <div className="p-3 space-y-1">
                    <SidebarItem icon={LayoutGrid} label="Audio" onClick={() => setActiveView("audio")} active={activeView === "audio"} />
                    <SidebarItem icon={FolderOpen} label="Stories" onClick={() => setActiveView("stories")} active={activeView === "stories"} />
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar px-3 py-2">
                    <div className="mb-6">
                        <h3 className="px-3 text-xs font-medium text-white/40 mb-2">Your chats</h3>
                        <div className="space-y-0.5">
                            {filteredUserChats.map((chat) => (
                                <div key={chat.id} className="relative group">
                                    <Link
                                        to={`/generate/${chat.id}`}
                                        onClick={() => setActiveView("chat")}
                                        className={cn(
                                            "flex items-center w-full px-3 py-2 text-sm text-left truncate rounded-lg transition-colors pr-9",
                                            chat.id === id ? "bg-white/10 text-white" : "text-white/80 hover:bg-white/5"
                                        )}
                                    >
                                        {chat.title || "Untitled Chat"}
                                    </Link>
                                    <button
                                        onClick={(e) => handleDeleteChat(e, chat.id)}
                                        className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1.5 hover:bg-white/20 rounded-md text-white/40 hover:text-red-400 transition-all"
                                        title="Delete Chat"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            ))}
                            {filteredUserChats.length === 0 && (
                                <div className="px-3 text-white/20 text-xs italic">No chats yet</div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-3 mt-auto border-t border-white/5">
                    <button className="flex items-center gap-3 w-full px-2 py-2 hover:bg-white/5 rounded-lg transition-colors text-left">
                        {currentUser?.photoURL ? (
                            <img src={currentUser.photoURL} alt="User" className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                            <div className="h-8 w-8 rounded bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white">
                                {currentUser ? currentUser.email[0].toUpperCase() : 'G'}
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{currentUser ? currentUser.displayName || currentUser.email : 'Guest'}</div>
                            <div className="text-xs text-white/40">Free Plan</div>
                        </div>
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col relative z-20 h-full">
                {/* Local Background Logo for Chat Area */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                    <img src="/Logo.svg" alt="" className="w-[60vw] max-w-[600px] h-auto opacity-[0.15] invert" />
                </div>

                {/* Back to library header included in main area */}
                <div className="absolute top-4 left-4 z-40 pointer-events-auto">
                    <button
                        type="button"
                        onClick={() => navigate('/library')}
                        className="flex items-center text-white/50 hover:text-white transition-colors bg-black/20 backdrop-blur-md px-3 py-1.5 rounded-full text-sm border border-white/5"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Library
                    </button>
                </div>

                {/* Messages Area */}
                <div className="relative z-10 flex-1 overflow-y-auto custom-scrollbar p-4 md:p-10 pb-64 flex flex-col items-center">
                    {activeView === "chat" && !hasMessages && storyGeneratedItems.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl" />
                    ) : activeView === "chat" ? (
                        <div className="w-full max-w-3xl space-y-8 pb-4">
                            {messages.map((msg, i) => (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    key={i}
                                    className={cn("flex gap-4", msg.role === 'assistant' ? "" : "flex-row-reverse")}
                                >
                                    <div className={cn(
                                        "space-y-1 max-w-[80%]",
                                        msg.role === 'assistant' ? "text-left" : "text-right"
                                    )}>
                                        <div className="text-xs font-medium text-white/40 px-1">{msg.role === 'assistant' ? 'AI Generator' : 'You'}</div>
                                        <div className={cn(
                                            "rounded-2xl px-5 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-lg break-words",
                                            msg.role === 'assistant' ? "bg-white/5 border border-white/5 text-white/90 rounded-tl-sm" : "bg-primary text-primary-foreground rounded-tr-sm"
                                        )}>
                                            {msg.content}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}

                            {storyGeneratedItems.map((reply) => (
                                <motion.div
                                    key={reply.key}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={cn("flex gap-4", reply.type === 'loading' && "items-center")}
                                >
                                    <div className={cn("space-y-1 max-w-[85%] text-left", reply.type === 'loading' && "max-w-none") }>
                                        {reply.type !== 'loading' && (
                                            <div className="text-xs font-medium text-white/40 px-1">illusionAi Story Generator</div>
                                        )}
                                        <div className={cn(
                                            "text-sm leading-relaxed whitespace-pre-wrap break-words text-white/90",
                                            reply.type === 'loading'
                                                ? "px-1 py-1"
                                                : "rounded-2xl px-5 py-3 shadow-lg bg-white/5 border border-white/5 rounded-tl-sm"
                                        )}>
                                            {(reply.type === 'image' || reply.type === 'audio') && (
                                                <div className="text-xs text-white/75 mb-2">{reply.message}</div>
                                            )}

                                            {reply.type === 'image' && (
                                                <div className="space-y-2">
                                                    <img src={reply.src} alt={`Chapter ${reply.chapter}`} className="rounded-lg border border-white/10 max-h-52 w-auto" />
                                                </div>
                                            )}

                                            {reply.type === 'audio' && (
                                                <div className="space-y-2">
                                                    <audio controls src={reply.src} className="w-full" />
                                                </div>
                                            )}

                                            {reply.type === 'loading' && (
                                                <div className="flex items-center">
                                                    <Loading size={56} />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                            <div className="h-38 w-full shrink-0" />
                            <div ref={messagesEndRef} />
                        </div>
                    ) : (
                        <div className="w-full max-w-3xl space-y-6 pb-4">
                            {storyLibraryLoading && (
                                <div className="rounded-2xl px-5 py-4 text-sm bg-white/5 border border-white/10 text-white/80">
                                    Loading generated content...
                                </div>
                            )}

                            {!storyLibraryLoading && activeView === "audio" && audioByStory.length === 0 && (
                                <div className="rounded-2xl px-5 py-4 text-sm bg-white/5 border border-white/10 text-white/60">
                                    No generated audio found.
                                </div>
                            )}

                            {!storyLibraryLoading && activeView === "stories" && storiesWithChapters.length === 0 && (
                                <div className="rounded-2xl px-5 py-4 text-sm bg-white/5 border border-white/10 text-white/60">
                                    No generated story text found.
                                </div>
                            )}

                            {!storyLibraryLoading && activeView === "audio" && audioByStory.map((story) => (
                                <motion.div
                                    key={story.key}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="rounded-2xl px-5 py-4 bg-white/5 border border-white/10"
                                >
                                    <div className="text-sm font-medium text-white/90 mb-3">{story.storyTitle}</div>
                                    <div className="space-y-3">
                                        {story.chapters.map((chapter, index) => (
                                            <div key={`${story.storyId}-audio-${index}`} className="space-y-1">
                                                <div className="text-xs text-white/60">{chapter.title || `Chapter ${chapter.chapter}`}</div>
                                                <audio controls src={chapter.src} className="w-full" />
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            ))}

                            {!storyLibraryLoading && activeView === "stories" && storiesWithChapters.map((story) => (
                                <motion.div
                                    key={story.key}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="rounded-2xl px-5 py-4 bg-white/5 border border-white/10"
                                >
                                    <div className="text-sm font-medium text-white/90 mb-3">{story.storyTitle}</div>
                                    <div className="space-y-5">
                                        {story.chapters.map((chapter, index) => (
                                            <div key={`${story.storyId}-chapter-${index}`} className="space-y-2">
                                                <div className="text-xs text-white/60">{chapter.title || `Chapter ${chapter.chapter}`}</div>
                                                {chapter.image && (
                                                    <img
                                                        src={chapter.image}
                                                        alt={chapter.title || `Chapter ${chapter.chapter}`}
                                                        className="rounded-lg border border-white/10 max-h-64 w-auto"
                                                    />
                                                )}
                                                {chapter.content && (
                                                    <div className="text-sm text-white/90 whitespace-pre-wrap leading-relaxed">{chapter.content}</div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Input Area (Fixed Bottom) */}
                <div className="absolute bottom-0 left-0 right-0 w-full flex justify-center p-4 md:p-6 z-30 pointer-events-none">
                    <div className="w-full max-w-3xl p-1.5 pt-4 relative pointer-events-auto">
                        <div className="mx-0 mb-2.5 flex items-center gap-2 justify-between">
                            <div className="flex items-center gap-2">
                                <img src="/Icon.svg" className="h-4 w-4 opacity-90" alt="AI" />
                                <h3 className="text-xs tracking-tighter text-white/90 drop-shadow-md">
                                    illusionAi Story Generator
                                </h3>
                            </div>
                            {latestStoryJob && (
                                <div className="text-[11px] text-white/80 bg-white/5 border border-white/10 rounded-full px-3 py-1 whitespace-nowrap">
                                    {`Status: ${latestStoryJob.status} | Chapters: ${latestStoryJob.progress?.chapters_processed || 0}/${latestStoryJob.progress?.chapters_total || 0} | Audio: ${latestStoryJob.progress?.audio_created || 0} | Images: ${latestStoryJob.progress?.images_created || 0} | Duration: ${latestStoryJob.duration_sec ?? "-"}s`}
                                </div>
                            )}
                        </div>

                        <div className="relative flex flex-col bg-black/40 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
                            {showGenerateSuggestion && (
                                <div className="px-3 pt-3 pb-1">
                                    <button
                                        type="button"
                                        onClick={applyGenerateSuggestion}
                                        className="w-full text-left rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-2 transition-colors"
                                    >
                                        <div className="text-xs text-white/90 font-medium">/generate</div>
                                        <div className="text-[11px] text-white/50">Create a story from a topic</div>
                                    </button>
                                </div>
                            )}

                            <div className="overflow-y-auto custom-scrollbar" style={{ maxHeight: hasMessages ? "200px" : "400px" }}>
                                <Textarea
                                    className={cn(
                                        "w-full resize-none rounded-xl rounded-b-none border-none bg-transparent px-4 py-3 text-white placeholder:text-white/40 focus-visible:ring-0 focus-visible:ring-offset-0 custom-scrollbar",
                                        isStoryGenerating && "animate-pulse placeholder:text-white/70",
                                        hasMessages ? "min-h-[72px]" : "min-h-[200px]"
                                    )}
                                    id="ai-input-15"
                                    onChange={(e) => {
                                        setValue(e.target.value);
                                        adjustHeight();
                                    }}
                                    onKeyDown={handleKeyDown}
                                    placeholder={
                                        isStoryGenerating
                                            ? "Generating story... please wait"
                                            : hasMessages
                                                ? "Reply to continue... \nTip: /generate <topic>"
                                                : `Describe a scene, an emotion, or a memory, and watch it come to life with depth and motion. \nTip: /generate <topic>`
                                    }
                                    ref={textareaRef}
                                    value={value}
                                />
                            </div>

                            <div className="flex h-14 items-center rounded-b-xl bg-transparent">
                                <div className="absolute right-3 bottom-3 left-3 flex w-[calc(100%-24px)] items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    className="flex h-8 items-center gap-1 rounded-md pr-2 pl-1 text-xs hover:bg-white/10 text-white ghost"
                                                    variant="ghost"
                                                >
                                                    <AnimatePresence mode="wait">
                                                        <motion.div
                                                            animate={{ opacity: 1, y: 0 }}
                                                            className="flex items-center gap-1"
                                                            exit={{ opacity: 0, y: 5 }}
                                                            initial={{ opacity: 0, y: -5 }}
                                                            key={selectedModel}
                                                            transition={{ duration: 0.15 }}
                                                        >
                                                            {MODEL_ICONS[selectedModel]}
                                                            {selectedModel}
                                                            <ChevronDown className="h-3 w-3 opacity-50" />
                                                        </motion.div>
                                                    </AnimatePresence>
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent
                                                className="min-w-[10rem] border-white/10 bg-neutral-900 text-white"
                                            >
                                                {AI_MODELS.map((model) => (
                                                    <DropdownMenuItem
                                                        className="flex items-center justify-between gap-2 hover:bg-white/10"
                                                        key={model}
                                                        onSelect={() => setSelectedModel(model)}
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            {MODEL_ICONS[model] || (
                                                                <Bot className="h-4 w-4 opacity-50" />
                                                            )}
                                                            <span>{model}</span>
                                                        </div>
                                                        {selectedModel === model && (
                                                            <Check className="h-4 w-4 text-blue-500" />
                                                        )}
                                                    </DropdownMenuItem>
                                                ))}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                        <div className="mx-0.5 h-4 w-px bg-white/10" />
                                        <label
                                            aria-label="Attach file"
                                            className="cursor-pointer rounded-lg bg-transparent p-2 hover:bg-white/10 text-white/40 hover:text-white"
                                        >
                                            <input className="hidden" type="file" />
                                            <Paperclip className="h-4 w-4 transition-colors" />
                                        </label>
                                    </div>
                                    <button
                                        onClick={handleSendMessage}
                                        aria-label="Send message"
                                        className="rounded-lg bg-white/5 p-2 hover:bg-white/10"
                                        disabled={!value.trim()}
                                        type="button"
                                    >
                                        <ArrowRight
                                            className={cn(
                                                "h-4 w-4 transition-opacity duration-200 text-white",
                                                value.trim() ? "opacity-100" : "opacity-30"
                                            )}
                                        />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
