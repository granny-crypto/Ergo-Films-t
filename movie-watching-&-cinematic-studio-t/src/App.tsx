import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import MovieWatcher from "./components/MovieWatcher";
import ShelfMovieCard from "./components/ShelfMovieCard";
import { Movie, ContinueWatchingItem, UserAccount } from "./types";
import UserPortal from "./components/UserPortal";
import { getPfpById } from "./lib/pfps";
import { 
  Play, 
  Info, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Check, 
  Tv, 
  Film, 
  TrendingUp, 
  Sparkles, 
  Star,
  ExternalLink,
  Volume2,
  VolumeX,
  RotateCcw,
  Menu,
  X,
  LogOut,
  Edit3
} from "lucide-react";

const highlightText = (text: string, query: string) => {
  if (!query || !query.trim()) return <span>{text}</span>;
  const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
  const regex = new RegExp(`(${escapedQuery})`, "gi");
  const parts = text.split(regex);
  return (
    <span>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-amber-500/25 text-amber-400 rounded-sm font-semibold border-b border-amber-400/40 px-[2px] py-[0.5px]">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  );
};

const GENRES = [
  { id: null, name: "All Genres" },
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 878, name: "Sci-Fi" },
  { id: 18, name: "Drama" },
  { id: 53, name: "Thriller" },
  { id: 14, name: "Fantasy" },
  { id: 35, name: "Comedy" },
  { id: 9648, name: "Mystery" },
  { id: 16, name: "Animation" },
];

export default function App() {
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [popularMovies, setPopularMovies] = useState<Movie[]>([]);
  const [scifiMovies, setScifiMovies] = useState<Movie[]>([]);
  const [popularTvSeries, setPopularTvSeries] = useState<Movie[]>([]);
  const [recommendedMovies, setRecommendedMovies] = useState<Movie[]>([]);
  const [isRecommendationsLoading, setIsRecommendationsLoading] = useState(false);
  const [billboardMovie, setBillboardMovie] = useState<Movie | null>(null);
  
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [isWatcherOpen, setIsWatcherOpen] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isHeaderSolid, setIsHeaderSolid] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [myList, setMyList] = useState<number[]>([157336]); // Pre-added item (Interstellar)
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [activeUser, setActiveUser] = useState<UserAccount | null>(() => {
    try {
      const stored = localStorage.getItem("ergowatch_active_user");
      return stored ? JSON.parse(stored) : null;
    } catch (err) {
      console.error(err);
      return null;
    }
  });
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const handleLoginSuccess = (account: UserAccount) => {
    setActiveUser(account);
    localStorage.setItem("ergowatch_active_user", JSON.stringify(account));
  };

  const handleLogout = () => {
    setActiveUser(null);
    localStorage.removeItem("ergowatch_active_user");
    setIsProfileDropdownOpen(false);
  };

  const handleUpdateProfile = (updated: UserAccount) => {
    setActiveUser(updated);
    localStorage.setItem("ergowatch_active_user", JSON.stringify(updated));
  };

  const loadContinueWatching = () => {
    if (!activeUser) {
      setContinueWatching([]);
      return;
    }
    try {
      const stored = localStorage.getItem(`ergowatch_continue_watching_${activeUser.username}`);
      if (stored) {
        setContinueWatching(JSON.parse(stored));
      } else {
        setContinueWatching([]);
      }
    } catch (err) {
      console.error("Error loading continue watching state:", err);
    }
  };

  const loadMyList = () => {
    if (!activeUser) {
      setMyList([157336]);
      return;
    }
    try {
      const stored = localStorage.getItem(`ergowatch_mylist_${activeUser.username}`);
      if (stored) {
        setMyList(JSON.parse(stored));
      } else {
        const defaultList = [157336];
        setMyList(defaultList);
        localStorage.setItem(`ergowatch_mylist_${activeUser.username}`, JSON.stringify(defaultList));
      }
    } catch (err) {
      console.error("Error loading watchlist state:", err);
    }
  };

  useEffect(() => {
    loadContinueWatching();
    loadMyList();
  }, [activeUser]);

  // Database-wide search effect with debounce
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/movies/search?query=${encodeURIComponent(searchTerm)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch (err) {
        console.error("Search query error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 450); // 450ms debounce to prevent hitting server limits too quickly

    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  // Dynamically fetch movie/TV recommendations similar to items in user's 'My List'
  useEffect(() => {
    async function loadRecommendations() {
      if (!myList || myList.length === 0) {
        setRecommendedMovies([]);
        return;
      }
      setIsRecommendationsLoading(true);
      try {
        const res = await fetch(`/api/movies/recommendations?ids=${myList.join(",")}`);
        if (res.ok) {
          const data = await res.json();
          setRecommendedMovies(data.results || []);
        }
      } catch (err) {
        console.error("Failed to load recommendations:", err);
      } finally {
        setIsRecommendationsLoading(false);
      }
    }

    loadRecommendations();
  }, [myList]);
  
  // Row references for desktop scrolling navigation
  const trendingRowRef = useRef<HTMLDivElement>(null);
  const popularRowRef = useRef<HTMLDivElement>(null);
  const scifiRowRef = useRef<HTMLDivElement>(null);
  const tvRowRef = useRef<HTMLDivElement>(null);
  const continueRowRef = useRef<HTMLDivElement>(null);
  const recommendationsRowRef = useRef<HTMLDivElement>(null);

  // Fetch movie shelves from API
  useEffect(() => {
    async function loadAllMovies() {
      try {
        // Fetch trending
        const trendRes = await fetch("/api/movies/trending");
        let trendData: Movie[] = [];
        if (trendRes.ok) {
          const res = await trendRes.json();
          trendData = res.results || [];
          setTrendingMovies(trendData);
        }

        // Fetch popular
        const popRes = await fetch("/api/movies/popular");
        let popData: Movie[] = [];
        if (popRes.ok) {
          const res = await popRes.json();
          popData = res.results || [];
          setPopularMovies(popData);
        }

        // Fetch TV series
        try {
          const tvRes = await fetch("/api/tv/popular");
          if (tvRes.ok) {
            const res = await tvRes.json();
            setPopularTvSeries(res.results || []);
          }
        } catch (tvErr) {
          console.error("Failed to load TV series", tvErr);
        }

        // Setup custom Sci-Fi shelf by filtering keyword descriptors or genre mapping
        const allFetched = [...trendData, ...popData];
        const scifiFiltered = allFetched.filter(
          (m, idx, self) => 
            self.findIndex((t) => t.id === m.id) === idx && // Deduplicate
            (m.genre_ids?.includes(878) || // Sci-Fi
             m.overview.toLowerCase().includes("space") || 
             m.overview.toLowerCase().includes("planet") ||
             m.overview.toLowerCase().includes("dimension") ||
             m.id === 157336 || m.id === 438631)
        );
        
        setScifiMovies(scifiFiltered.length > 0 ? scifiFiltered : allFetched.slice(2, 8));

        // Choose dynamic Billboard showcase
        if (trendData.length > 0) {
          // Default to Interstellar or Dune if present, otherwise first trending item
          const primeHighlight = trendData.find(m => m.id === 157336 || m.id === 438631) || trendData[0];
          setBillboardMovie(primeHighlight);
        }
      } catch (err) {
        console.error("Failed to load Netflix home lists:", err);
      }
    }

    loadAllMovies();
  }, []);

  // Sticky header scroll behavior
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setIsHeaderSolid(true);
      } else {
        setIsHeaderSolid(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Quick list add/remove helper
  const toggleMyList = (id: number) => {
    if (!activeUser) return;
    let updatedList: number[];
    if (myList.includes(id)) {
      updatedList = myList.filter(item => item !== id);
    } else {
      updatedList = [...myList, id];
    }
    setMyList(updatedList);
    try {
      localStorage.setItem(`ergowatch_mylist_${activeUser.username}`, JSON.stringify(updatedList));
    } catch (err) {
      console.error("Failed to save watchlist:", err);
    }
  };

  // Scrolling row utilities
  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, direction: "left" | "right") => {
    if (ref.current) {
      const scrollAmt = direction === "left" ? -500 : 500;
      ref.current.scrollBy({ left: scrollAmt, behavior: "smooth" });
    }
  };

  const handleOpenWatcher = (movie: Movie) => {
    setSelectedMovie(movie);
    setIsWatcherOpen(true);
  };

  const hasSearch = searchTerm.trim().length > 0;

  const filteredTrending = selectedGenreId
    ? trendingMovies.filter((m) => m.genre_ids?.includes(selectedGenreId))
    : trendingMovies;

  const filteredPopular = selectedGenreId
    ? popularMovies.filter((m) => m.genre_ids?.includes(selectedGenreId))
    : popularMovies;

  const filteredScifi = selectedGenreId
    ? scifiMovies.filter((m) => m.genre_ids?.includes(selectedGenreId))
    : scifiMovies;

  const filteredRecommendations = selectedGenreId
    ? recommendedMovies.filter((m) => m.genre_ids?.includes(selectedGenreId))
    : recommendedMovies;

  if (!activeUser) {
    return (
      <div id="cinema-layout" className="min-h-screen bg-[#09090b] text-neutral-100 flex items-center justify-center select-none font-sans antialiased">
        <UserPortal
          onLoginSuccess={handleLoginSuccess}
          activeUser={null}
          onLogout={handleLogout}
        />
      </div>
    );
  }

  return (
    <div id="cinema-layout" className="min-h-screen bg-[#09090b] text-neutral-100 overflow-x-hidden select-none font-sans antialiased">
      
      {/* 1. BOUTIQUE CINEMATIC BLURRED NAVBAR */}
      <header 
        id="cinema-navbar"
        className={`fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 sm:px-12 py-5 transition-all duration-500 ease-out ${
          isHeaderSolid 
            ? "bg-[#09090b]/85 backdrop-blur-xl border-b border-white/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.5)]" 
            : "bg-gradient-to-b from-black/80 via-black/30 to-transparent"
        }`}
      >
        <div className="flex items-center gap-10">
          {/* Elite minimalist text logo */}
          <div 
            onClick={() => { setSearchTerm(""); }}
            className="group cursor-pointer select-none flex flex-col items-start gap-0.5"
          >
            <h1 className="text-white font-display font-semibold text-lg sm:text-xl tracking-[0.18em] transition duration-300 group-hover:text-amber-500">
              E R G O - W A T C H
            </h1>
            <span className="text-[7.5px] font-mono tracking-[0.3em] text-neutral-400 font-medium uppercase group-hover:text-shadow-sm">
              CINEMA CURATION
            </span>
          </div>
          
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold tracking-wider uppercase text-neutral-400">
            <button 
              onClick={() => setSearchTerm("")} 
              className={`hover:text-white transition-colors duration-300 cursor-pointer ${!hasSearch ? "text-white" : ""}`}
            >
              Curation
            </button>
            <button 
              onClick={() => setSearchTerm("Space")} 
              className="hover:text-white transition-colors duration-300 cursor-pointer"
            >
              Sci-Fi
            </button>
            <button 
              onClick={() => setIsWatcherOpen(true)} 
              className="hover:text-white transition-colors duration-300 cursor-pointer text-amber-500 font-bold"
            >
              🍿 Watcher Room
            </button>
          </nav>
        </div>

        {/* Search tool and custom avatar portal */}
        <div className="flex items-center gap-5">
          <div className="relative flex items-center">
            <Search className="absolute left-3 text-neutral-400 w-3.5 h-3.5 pointer-events-none" />
            <input
              id="global-search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search curations..."
              className="bg-neutral-900/60 border border-white/[0.06] text-xs pl-9 pr-4 py-2 rounded-full w-44 sm:w-64 focus:w-52 sm:focus:w-80 focus:outline-none focus:border-amber-500/40 focus:bg-neutral-950 transition-all text-neutral-200 placeholder-neutral-500 font-medium"
            />
          </div>

          {/* Luxury dynamic outline avatar & dropdown */}
          {activeUser && (() => {
            const pfp = getPfpById(activeUser.pfpId);
            return (
              <div id="account-dropdown-wrapper" className="relative">
                <button 
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className={`w-9 h-9 rounded-full bg-gradient-to-tr ${pfp.gradient} flex items-center justify-center text-lg hover:scale-105 active:scale-95 transition-all duration-300 shadow-xl shrink-0 cursor-pointer border border-white/10`}
                  title={`Streaming as ${activeUser.displayName} (@${activeUser.username})`}
                >
                  <span>{pfp.emoji}</span>
                </button>

                <AnimatePresence>
                  {isProfileDropdownOpen && (
                    <>
                      {/* Click outside backdrop overlay */}
                      <div 
                        className="fixed inset-0 z-40 bg-transparent" 
                        onClick={() => setIsProfileDropdownOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute right-0 mt-3 w-56 bg-neutral-950 border border-white/[0.08] rounded-xl p-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.8)] z-50 text-left"
                      >
                        <div className="px-3.5 py-3 border-b border-white/[0.04] mb-1.5">
                          <p className="text-xs font-bold text-white leading-none truncate">
                            {activeUser.displayName}
                          </p>
                          <p className="text-[10px] font-mono text-neutral-500 lowercase mt-1 leading-none truncate">
                            @{activeUser.username}
                          </p>
                        </div>

                        <button
                          onClick={() => {
                            setIsProfileDropdownOpen(false);
                            setIsEditProfileOpen(true);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
                        >
                          <Edit3 className="w-4 h-4 text-amber-500/80" />
                          <span>Customize Profile</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsProfileDropdownOpen(false);
                            setIsEditProfileOpen(false);
                            setActiveUser(null);
                            localStorage.removeItem("ergowatch_active_user");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/5 transition-colors mt-0.5 cursor-pointer text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Switch / Log Out</span>
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            );
          })()}

          {/* Luxury hamburger button for mobile menu */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900/60 border border-white/[0.06] text-neutral-300 hover:text-white cursor-pointer transition-all active:scale-95 shrink-0"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* 1b. RESPONSIVE MOBILE SLIDE-OUT MENU */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black z-50 backdrop-blur-sm md:hidden"
            />

            {/* Slide-out drawer content */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[280px] sm:w-[320px] bg-neutral-950 border-l border-white/[0.08] p-6 z-50 flex flex-col justify-between shadow-2xl md:hidden"
            >
              <div>
                {/* Header of mobile menu */}
                <div className="flex items-center justify-between pb-6 border-b border-white/[0.06] mb-8">
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="text-white font-display font-semibold text-base tracking-[0.15em]">
                      E R G O - W A T C H
                    </span>
                    <span className="text-[6.5px] font-mono tracking-[0.25em] text-neutral-400 font-medium uppercase">
                      Cinema Navigation
                    </span>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="h-8 w-8 rounded-full bg-neutral-900 border border-white/[0.06] flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer active:scale-90 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Navigation Links list */}
                <nav className="flex flex-col gap-4">
                  <span className="text-[9px] font-mono tracking-[0.2em] text-neutral-500 uppercase font-bold mb-1">
                    Explore
                  </span>
                  
                  <button
                    onClick={() => {
                      setSearchTerm("");
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer text-left text-sm font-semibold tracking-wider uppercase ${
                      !hasSearch
                        ? "bg-neutral-900 text-white border-l-2 border-amber-500 pl-3.5"
                        : "text-neutral-400 hover:text-white hover:bg-neutral-900/40"
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Curation
                  </button>

                  <button
                    onClick={() => {
                      setSearchTerm("Space");
                      setIsMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer text-left text-sm font-semibold tracking-wider uppercase ${
                      searchTerm === "Space"
                        ? "bg-neutral-900 text-white border-l-2 border-amber-500 pl-3.5"
                        : "text-neutral-400 hover:text-white hover:bg-neutral-900/40"
                    }`}
                  >
                    <TrendingUp className="w-4 h-4 text-amber-500" />
                    Sci-Fi
                  </button>

                  <button
                    onClick={() => {
                      setIsWatcherOpen(true);
                      setIsMobileMenuOpen(false);
                    }}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-900/40 transition-all cursor-pointer text-left text-sm font-semibold tracking-wider uppercase"
                  >
                    <span className="text-base leading-none">🍿</span>
                    Watcher Room
                  </button>
                </nav>
              </div>

              {/* Bottom Profile / Quick Info */}
              <div className="pt-6 border-t border-white/[0.06] flex items-center gap-3">
                <div className="w-10 h-10 rounded-full border border-white/[0.08] p-0.5 overflow-hidden shadow-xl shrink-0">
                  <img
                    src="https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png"
                    alt="Avatar Profile"
                    className="w-full h-full object-cover rounded-full"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex flex-col truncate">
                  <span className="text-xs font-semibold text-neutral-200">FirstGPT5</span>
                  <span className="text-[10px] font-mono text-neutral-500">Premium Curator</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* SEARCH VIEW OR HOME VIEW */}
      {hasSearch ? (
        <div id="search-results-section" className="pt-28 px-6 sm:px-12 pb-20 min-h-screen bg-[#09090b]">
          <div className="flex items-center gap-3 mb-8 border-b border-white/[0.04] pb-4">
            <h2 className="text-lg sm:text-xl font-display font-medium text-neutral-400">
              Matches for <span className="text-white font-semibold">"{searchTerm}"</span>
            </h2>
            {isSearching && (
              <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-amber-500 border-t-transparent"></div>
            )}
          </div>
          
          {isSearching && searchResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-neutral-500 gap-3">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-amber-500 border-t-transparent"></div>
              <span className="text-xs font-mono uppercase tracking-widest text-neutral-400">Searching archive...</span>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="text-center py-32 text-neutral-500 text-sm max-w-md mx-auto leading-relaxed">
              No matching titles curated in the database level. Try searching for other classics like <span className="text-neutral-300">"Space"</span>, <span className="text-neutral-300">"Interstellar"</span>, or <span className="text-neutral-300">"Dune"</span>.
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6"
            >
              {searchResults.map((movie, idx) => (
                <motion.div 
                  id={`search-card-${movie.id}`}
                  key={movie.id}
                  onClick={() => handleOpenWatcher(movie)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                  whileHover={{ y: -6, transition: { duration: 0.2 } }}
                  className="bg-neutral-900/40 rounded-lg overflow-hidden cursor-pointer group border border-white/[0.04] hover:border-amber-500/30 hover:shadow-[0_12px_40px_rgba(0,0,0,0.6)] transition-all duration-300"
                >
                  <div className="relative aspect-[2/3] bg-neutral-950 overflow-hidden">
                    {movie.poster_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                        alt={movie.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-neutral-700">
                        <Film strokeWidth={1} size={36} />
                      </div>
                    )}
                    
                    {/* Modern Overlay Content */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                      <span className="text-[9px] font-mono uppercase tracking-widest text-amber-500 font-bold mb-1">
                        ★ {movie.vote_average ? movie.vote_average.toFixed(1) : "N/A"}
                      </span>
                      <h4 className="text-xs sm:text-sm font-semibold text-white leading-tight mb-0.5 max-h-8 overflow-hidden">
                        {highlightText(movie.title, searchTerm)}
                      </h4>
                      <p className="text-[10px] text-neutral-400 font-mono">
                        {movie.release_date?.split("-")[0] || "Curated"}
                      </p>
                    </div>
                  </div>
                  
                  {/* Under-Card subtle Info block for default readability */}
                  <div className="p-3 bg-neutral-950/40 group-hover:bg-neutral-900/60 transition-colors duration-300 border-t border-white/[0.02]">
                    <h4 className="text-xs font-semibold text-neutral-200 truncate group-hover:text-white transition-colors">
                      {highlightText(movie.title, searchTerm)}
                    </h4>
                    <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-neutral-400">
                      <span>{movie.release_date?.split("-")[0] || "—"}</span>
                      <span>•</span>
                      <span className="text-amber-500 font-semibold">{movie.vote_average ? `★ ${movie.vote_average.toFixed(1)}` : "—"}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      ) : (
        <>
          {/* 2. SPECTACULAR CINEMATIC EDITORIAL HERO */}
          {billboardMovie && (
            <motion.section 
              id="billboard-hero"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.1 }}
              className="relative w-full h-[58vw] min-h-[550px] max-h-[820px] overflow-hidden flex flex-col justify-end pb-[7%] pl-6 sm:pl-16 pr-6"
            >
              {/* Giant high-fidelity background image with pristine custom cinema gradients */}
              <div className="absolute inset-0 z-0">
                {billboardMovie.backdrop_path ? (
                  <motion.img 
                    initial={{ scale: 1.05 }}
                    animate={{ scale: 1.0 }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    src={`https://image.tmdb.org/t/p/original${billboardMovie.backdrop_path}`} 
                    alt={billboardMovie.title} 
                    className="w-full h-full object-cover scale-102"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full bg-[#09090b]" />
                )}
                {/* Cinema Left, Top, and Bottom fade gradients */}
                <div className="absolute inset-0 cinema-gradient-left" />
                <div className="absolute inset-0 cinema-gradient-bottom" />
                <div className="absolute inset-0 cinema-gradient-top" />
              </div>

              {/* Foreground Content Card Layout */}
              <div className="relative z-10 max-w-[95%] sm:max-w-[48%] flex flex-col select-none text-left">
                {/* Curator's selection card header */}
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex items-center gap-2.5 mb-3"
                >
                  <span className="text-amber-500 font-display font-bold text-xs uppercase tracking-[0.25em]">
                    ★ Featured Curation
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-white/20"></span>
                  <span className="text-neutral-400 font-medium text-[10px] tracking-wider uppercase">
                    Obsidian Selection
                  </span>
                </motion.div>

                <motion.h1 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45, duration: 0.6 }}
                  className="text-4xl sm:text-5xl md:text-6xl font-semibold text-white leading-tight font-display tracking-tight mb-5 drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
                >
                  {billboardMovie.title}
                </motion.h1>

                {/* Refined metadata tags without extreme letter tracking */}
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="flex flex-wrap items-center gap-3.5 text-xs font-medium mb-5 text-neutral-300 drop-shadow"
                >
                  <span className="text-emerald-500 font-bold">98% Match Rating</span>
                  <span className="text-neutral-400">•</span>
                  <span>{billboardMovie.release_date?.split("-")[0] || "2024"}</span>
                  <span className="text-neutral-400">•</span>
                  <span className="border border-white/10 px-1.5 py-0.5 rounded text-[9px] font-mono text-neutral-200">PG-13</span>
                  <span className="border border-white/15 text-[9px] px-1.5 py-0.5 rounded text-neutral-300 font-mono">UHD 4K</span>
                </motion.div>

                <p className="text-neutral-300/90 text-xs sm:text-sm md:text-base leading-relaxed mb-8 font-normal max-w-[95%] drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)] line-clamp-3 sm:line-clamp-4">
                  {billboardMovie.overview}
                </p>

                {/* Fully customizable polished action bar */}
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="flex items-center flex-wrap gap-4"
                >
                  <button 
                    id="billboard-play-button"
                    onClick={() => handleOpenWatcher(billboardMovie)}
                    className="flex items-center justify-center gap-3 px-8 py-3 bg-white hover:bg-neutral-100 text-black font-semibold rounded-full transition-all duration-300 active:scale-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)] text-sm sm:text-base outline-none cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current text-black" />
                    Play Stream
                  </button>
                  
                  <button 
                    id="billboard-info-button"
                    onClick={() => handleOpenWatcher(billboardMovie)}
                    className="flex items-center justify-center gap-3 px-8 py-3 bg-neutral-900/70 text-white font-semibold rounded-full border border-white/[0.08] hover:bg-neutral-850/80 transition-all duration-300 active:scale-95 shadow-xl text-sm sm:text-base backdrop-blur-md outline-none cursor-pointer"
                  >
                    <Info className="w-4.5 h-4.5 text-neutral-300" />
                    Details
                  </button>
                  
                  {/* Playlist add action with custom micro-animations */}
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => toggleMyList(billboardMovie.id)}
                    className="h-11 w-11 flex items-center justify-center bg-neutral-900/50 border border-white/[0.08] hover:border-amber-500/40 rounded-full text-white transition duration-300 cursor-pointer"
                    title={myList.includes(billboardMovie.id) ? "Remove from my playlist" : "Save to my list"}
                  >
                    {myList.includes(billboardMovie.id) ? (
                      <Check className="text-amber-500" size={17} strokeWidth={2.5} />
                    ) : (
                      <Plus size={17} strokeWidth={2.5} />
                    )}
                  </motion.button>
                </motion.div>
              </div>

              {/* Minimal audio speaker widget */}
              <div className="absolute right-6 sm:right-16 bottom-[14%] flex items-center">
                <button 
                  onClick={() => setIsMuted(!isMuted)}
                  className="h-10 w-10 bg-neutral-950/40 border border-white/[0.05] hover:border-amber-500/30 rounded-full flex items-center justify-center text-neutral-300 hover:text-white transition-all duration-300 outline-none cursor-pointer"
                >
                  {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>
              </div>
            </motion.section>
          )}

          {/* 3. HIGH-END HORIZONTAL CURATIONS */}
          <section id="rows-shelf-grid" className="relative z-20 px-6 sm:px-16 -mt-16 sm:-mt-24 pb-24 flex flex-col gap-12 bg-gradient-to-b from-transparent to-[#09090b]/80">
            
            {/* GENRE FILTERS ROW */}
            <div id="genre-filters-row" className="relative z-30 -mt-4 sm:mt-0 bg-neutral-950/40 border border-white/[0.03] backdrop-blur-md rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono tracking-[0.25em] text-neutral-400 uppercase font-bold">
                    Filter by Genre
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                </div>
                {selectedGenreId !== null && (
                  <button
                    onClick={() => setSelectedGenreId(null)}
                    className="text-[10px] font-mono text-amber-500 hover:text-amber-400 transition-colors flex items-center gap-1 cursor-pointer font-bold uppercase tracking-wider"
                  >
                    Reset Filter ×
                  </button>
                )}
              </div>
              
              <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
                {GENRES.map((g) => {
                  const isActive = selectedGenreId === g.id;
                  return (
                    <button
                      key={g.id ?? "all"}
                      onClick={() => setSelectedGenreId(g.id)}
                      className={`px-4 py-2 text-xs font-semibold rounded-full border transition-all duration-300 whitespace-nowrap cursor-pointer hover:scale-105 active:scale-95 ${
                        isActive
                          ? "bg-amber-500 border-amber-500 text-neutral-950 shadow-[0_4px_16px_rgba(245,158,11,0.3)]"
                          : "bg-neutral-900/60 border-white/[0.05] text-neutral-400 hover:text-white hover:bg-neutral-850 hover:border-white/10"
                      }`}
                    >
                      {g.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ROW: CONTINUE WATCHING */}
            {continueWatching.length > 0 && (
              <div id="shelf-continue-watching" className="group/row relative">
                <h3 className="text-sm font-display tracking-wider uppercase text-neutral-300 group-hover/row:text-white transition-colors duration-300 flex items-center gap-2 mb-3 cursor-pointer">
                  <span>Continue Watching</span> 
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </h3>
                
                <div className="relative">
                  <button 
                    onClick={() => {
                      if (continueRowRef.current) {
                        continueRowRef.current.scrollBy({ left: -300, behavior: "smooth" });
                      }
                    }}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-r-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 text-neutral-400" />
                  </button>

                  <div 
                    ref={continueRowRef}
                    id="continue-scroller"
                    className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth py-3 pr-8"
                  >
                    {continueWatching.map((item) => {
                      const movieObj: Movie = {
                        id: item.id,
                        title: item.title,
                        original_title: item.title,
                        poster_path: item.poster_path,
                        backdrop_path: item.backdrop_path,
                        media_type: item.media_type,
                        overview: "",
                        genre_ids: [],
                        release_date: "",
                        vote_average: 0,
                        vote_count: 0,
                        popularity: 0
                      };
                      
                      return (
                        <motion.div 
                          id={`continue-card-${item.id}`}
                          key={item.id}
                          onClick={() => handleOpenWatcher(movieObj)}
                          whileHover={{ y: -5, transition: { duration: 0.25 } }}
                          className="flex-shrink-0 w-[200px] sm:w-[260px] aspect-video bg-neutral-900/60 rounded-lg overflow-hidden relative cursor-pointer shadow-[0_4px_24px_rgba(0,0,0,0.4)] hover:shadow-[0_12px_36px_rgba(0,0,0,0.7)] border border-white/[0.04] hover:border-amber-500/20 transition-all duration-300 select-none group"
                        >
                          {item.backdrop_path ? (
                            <img 
                              src={`https://image.tmdb.org/t/p/w300${item.backdrop_path}`} 
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full bg-neutral-950 flex items-center justify-center text-xs text-neutral-500">
                              {item.title}
                            </div>
                          )}
                          
                          {/* Progress Overlay & Title Card */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex flex-col justify-end p-3">
                            <span className="text-[9px] font-mono tracking-widest text-amber-500 uppercase font-semibold mb-0.5">
                              {item.media_type === "tv" ? `S${item.currentSeason} E${item.currentEpisode}` : "Movie"}
                            </span>
                            <h4 className="text-xs font-bold text-white truncate max-w-full">
                              {item.title}
                            </h4>
                            {item.media_type === "tv" && item.currentEpisodeName && (
                              <p className="text-[10px] text-neutral-400 truncate mt-0.5 max-w-full font-sans font-normal">
                                {item.currentEpisodeName}
                              </p>
                            )}
                            
                            {/* Linear Netflix styling progress bar */}
                            <div className="w-full h-1 bg-neutral-800 rounded-full mt-2 overflow-hidden">
                              <div 
                                className="bg-amber-500 h-full rounded-full"
                                style={{ width: `${item.progressPercent}%` }}
                              ></div>
                            </div>
                          </div>

                          {/* Soft play hover button badge */}
                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <div className="h-7 w-7 rounded-full bg-amber-500 text-neutral-950 flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform duration-300">
                              <Play size={11} className="fill-current ml-0.5" />
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  <button 
                    onClick={() => {
                      if (continueRowRef.current) {
                        continueRowRef.current.scrollBy({ left: 300, behavior: "smooth" });
                      }
                    }}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-l-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 text-neutral-400" />
                  </button>
                </div>
              </div>
            )}

            {/* ROW 1: TRENDING NOW */}
            {filteredTrending.length > 0 && (
              <div id="shelf-trending" className="group/row relative">
                <h3 className="text-sm font-display tracking-wider uppercase text-neutral-300 group-hover/row:text-white transition-colors duration-300 flex items-center gap-2 mb-3 cursor-pointer">
                  <span>Trending Projections</span> 
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </h3>
                
                {/* Horizontal Sliding Stage */}
                <div className="relative">
                  {/* Left scroll control arrow */}
                  <button 
                    onClick={() => scrollRow(trendingRowRef, "left")}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-r-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 text-neutral-400" />
                  </button>
 
                  <div 
                    ref={trendingRowRef}
                    id="trending-scroller"
                    className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth py-3 pr-8"
                  >
                    {filteredTrending.map((movie) => (
                      <ShelfMovieCard
                        key={movie.id}
                        movie={movie}
                        onClick={() => handleOpenWatcher(movie)}
                        variant="poster"
                        widthClass="w-[140px] sm:w-[185px] md:w-[220px]"
                        heightClass="aspect-[2/3]"
                      />
                    ))}
                  </div>
 
                  {/* Right scroll control arrow */}
                  <button 
                    onClick={() => scrollRow(trendingRowRef, "right")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-l-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 text-neutral-400" />
                  </button>
                </div>
              </div>
            )}

            {/* ROW: RECOMMENDED FOR YOU (Dynamic matching from My List) */}
            {filteredRecommendations.length > 0 && (
              <div id="shelf-recommendations" className="group/row relative">
                <h3 className="text-sm font-display tracking-wider uppercase text-neutral-300 group-hover/row:text-white transition-colors duration-300 flex items-center gap-2 mb-3 cursor-pointer">
                  <span>Recommended for You</span> 
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </h3>
                
                <div className="relative">
                  <button 
                    onClick={() => scrollRow(recommendationsRowRef, "left")}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-r-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 text-neutral-400" />
                  </button>

                  <div 
                    ref={recommendationsRowRef}
                    id="recommendations-scroller"
                    className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth py-3 pr-8"
                  >
                    {filteredRecommendations.map((movie) => (
                      <ShelfMovieCard
                        key={`rec-${movie.id}`}
                        movie={movie}
                        onClick={() => handleOpenWatcher(movie)}
                        variant="backdrop"
                        widthClass="w-[220px] sm:w-[280px] md:w-[320px]"
                        heightClass="aspect-video"
                      />
                    ))}
                  </div>

                  <button 
                    onClick={() => scrollRow(recommendationsRowRef, "right")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-l-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 text-neutral-400" />
                  </button>
                </div>
              </div>
            )}
 
            {/* ROW 2: BLOCKBUSTER POPULAR (WIDESCREEN BACKDROP LOOK) */}
            {filteredPopular.length > 0 && (
              <div id="shelf-popular" className="group/row relative">
                <h3 className="text-sm font-display tracking-wider uppercase text-neutral-300 group-hover/row:text-white transition-colors duration-300 flex items-center gap-2 mb-3 cursor-pointer">
                  <span>Award-Winning Classics</span> 
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </h3>
                
                <div className="relative">
                  <button 
                    onClick={() => scrollRow(popularRowRef, "left")}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-r-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 text-neutral-400" />
                  </button>
 
                  <div 
                    ref={popularRowRef}
                    id="popular-scroller"
                    className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth py-3 pr-8"
                  >
                    {filteredPopular.map((movie) => (
                      <ShelfMovieCard
                        key={movie.id}
                        movie={movie}
                        onClick={() => handleOpenWatcher(movie)}
                        variant="backdrop"
                        widthClass="w-[220px] sm:w-[280px] md:w-[320px]"
                        heightClass="aspect-video"
                      />
                    ))}
                  </div>
 
                  <button 
                    onClick={() => scrollRow(popularRowRef, "right")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-l-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 text-neutral-400" />
                  </button>
                </div>
              </div>
            )}
 
            {/* ROW 3: SCI-FI & COSMIC FAVORITES */}
            {filteredScifi.length > 0 && (
              <div id="shelf-scifi" className="group/row relative">
                <h3 className="text-sm font-display tracking-wider uppercase text-neutral-300 group-hover/row:text-white transition-colors duration-300 flex items-center gap-2 mb-3 cursor-pointer">
                  <span>Cosmic Interpretations</span> 
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-500"></span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </h3>
                
                <div className="relative">
                  <button 
                    onClick={() => scrollRow(scifiRowRef, "left")}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-r-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 text-neutral-400" />
                  </button>
 
                  <div 
                    ref={scifiRowRef}
                    id="scifi-scroller"
                    className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth py-3 pr-8"
                  >
                    {filteredScifi.map((movie) => (
                      <ShelfMovieCard
                        key={movie.id}
                        movie={movie}
                        onClick={() => handleOpenWatcher(movie)}
                        variant="poster"
                        widthClass="w-[140px] sm:w-[185px] md:w-[220px]"
                        heightClass="aspect-[2/3]"
                      />
                    ))}
                  </div>
 
                  <button 
                    onClick={() => scrollRow(scifiRowRef, "right")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-l-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 text-neutral-400" />
                  </button>
                </div>
              </div>
            )}
            
            {/* ROW 4: TV SERIES & SERIALS */}
            {popularTvSeries.length > 0 && (
              <div id="shelf-tv" className="group/row relative">
                <h3 className="text-sm font-display tracking-wider uppercase text-neutral-300 group-hover/row:text-white transition-colors duration-300 flex items-center gap-2 mb-3 cursor-pointer">
                  <span>Award-Winning TV Series & Serials</span> 
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </h3>
                
                <div className="relative">
                  <button 
                    onClick={() => scrollRow(tvRowRef, "left")}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-r-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 text-neutral-400" />
                  </button>
 
                  <div 
                    ref={tvRowRef}
                    id="tv-scroller"
                    className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth py-3 pr-8"
                  >
                    {popularTvSeries.map((show) => (
                      <ShelfMovieCard
                        key={show.id}
                        movie={show}
                        onClick={() => handleOpenWatcher(show)}
                        variant="poster"
                        widthClass="w-[140px] sm:w-[185px] md:w-[220px]"
                        heightClass="aspect-[2/3]"
                      />
                    ))}
                  </div>
 
                  <button 
                    onClick={() => scrollRow(tvRowRef, "right")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-30 h-[92%] w-10 bg-black/60 backdrop-blur-md hover:bg-black/90 text-white flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 border-none rounded-l-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 text-neutral-400" />
                  </button>
                </div>
              </div>
            )}

            {/* EMPTY STATE fallback if filtered shelves are all empty */}
            {selectedGenreId !== null && filteredTrending.length === 0 && filteredPopular.length === 0 && filteredScifi.length === 0 && (
              <div id="shelf-empty-state" className="flex flex-col items-center justify-center py-20 text-center border border-white/[0.04] rounded-2xl bg-neutral-900/10 backdrop-blur-md px-6">
                <div className="h-12 w-12 rounded-full bg-neutral-900 flex items-center justify-center border border-white/[0.05] mb-4">
                  <Sparkles className="w-5 h-5 text-neutral-500" />
                </div>
                <h4 className="text-sm font-semibold text-neutral-300 font-display uppercase tracking-widest">No matching curations</h4>
                <p className="text-xs text-neutral-500 mt-2 max-w-xs leading-relaxed font-sans font-normal">
                  No curated titles in Trending, Popular, or Sci-Fi shelves match this specific genre filter.
                </p>
                <button
                  onClick={() => setSelectedGenreId(null)}
                  className="mt-6 px-5 py-2 bg-neutral-900 hover:bg-neutral-850 border border-white/[0.06] hover:border-white/[0.12] text-xs font-semibold text-white rounded-full transition-all cursor-pointer active:scale-95"
                >
                  Reset Genre Filter
                </button>
              </div>
            )}
            
          </section>
 
          {/* BOUTIQUE CINEMATIC MINIMAL FOOTER */}
          <footer className="border-t border-white/[0.04] bg-[#060608] py-14 px-8 text-neutral-500 text-center font-sans">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 text-xs">
              <div className="flex flex-wrap justify-center gap-6 sm:justify-start font-medium text-neutral-400">
                <a href="#watcher" onClick={() => setIsWatcherOpen(true)} className="hover:text-amber-500 transition-colors duration-200">Screening Panel</a>
                <a href="#about" onClick={() => setIsWatcherOpen(true)} className="hover:text-amber-500 transition-colors duration-200">Catalog Registry</a>
                <a href="#contact" onClick={() => setIsWatcherOpen(true)} className="hover:text-amber-500 transition-colors duration-200">Support Console</a>
              </div>
              <div className="flex flex-col items-center md:items-end gap-1.5 text-[11px] text-neutral-500 font-mono">
                <span>&copy; 2026 ERGO-WATCH CINEMA • PRIVATELY CURATED</span>
                <span className="text-[9px] text-neutral-600">STREAMS DIRECTED THROUGH SECURED AD-FREE PATHWAYS</span>
              </div>
            </div>
          </footer>
        </>
      )}
 
      {/* DETAILED CINEMA WATCHER MODAL COMPONENT */}
      <MovieWatcher
        isOpen={isWatcherOpen}
        onClose={() => setIsWatcherOpen(false)}
        initialMovie={selectedMovie}
        onProgressUpdate={loadContinueWatching}
        activeUser={activeUser}
      />

      {/* 4. EDIT PROFILE CUSTOMIZATION MODAL */}
      <AnimatePresence>
        {isEditProfileOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Dark overlay background */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditProfileOpen(false)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            {/* Modal dialog body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-md bg-neutral-950 border border-white/[0.08] rounded-2xl p-6 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.85)] z-10"
            >
              <button
                onClick={() => setIsEditProfileOpen(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <UserPortal
                isEditModalOnly={true}
                activeUser={activeUser}
                onLoginSuccess={() => {}}
                onLogout={handleLogout}
                onUpdateProfile={handleUpdateProfile}
                onCloseEditModal={() => setIsEditProfileOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
 
    </div>
  );
}
