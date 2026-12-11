import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  CalendarPlus,
  BookOpen,
  CreditCard,
  User,
  Sun,
  Moon,
  LogOut,
  Calendar,
  CheckCircle2,
  Clock,
  Video,
  FileText,
  MessageSquare,
  MapPin,
  Check,
  Edit2,
  X,
  Download,
  AlertTriangle,
  Menu,
  HelpCircle,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import { apiFetch, apiDownload, peso } from "../../lib/api";
import logoImage from "../../assets/livestream-logo.png";
import BillingPayments from "./BillingPayments";
import ClientProfile from "./ClientProfile";
import ChatbotModal from "./ChatbotModal";

const ClientDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [navOpen, setNavOpen] = useState(false); // mobile menu
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isChatbotDismissed, setIsChatbotDismissed] = useState(false);

  // Dynamic user data state 
  const [userData, setUserData] = useState({
    id: null,
    fullName: "",
    firstName: "",
    email: "",
    initials: "--",
  });

  // Edit Equipment Modal States
  const [selectedBookingForEdit, setSelectedBookingForEdit] = useState(null);
  const [modalEquipments, setModalEquipments] = useState([]);
  const [updatingEquipment, setUpdatingEquipment] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [showGuide, setShowGuide] = useState(
    () => localStorage.getItem("streamsync_client_guide_dismissed") !== "1"
  );
  const [showFullGuide, setShowFullGuide] = useState(false);
  const bookingsRequestIdRef = React.useRef(0);

  // Available equipment list inside the edit modal
  const editableInventory = [
    { id: "cam-4k", name: "4K Cinema Camera", category: "Cameras", price: 15000 },
    { id: "cam-pro", name: "Professional HD Camera", category: "Cameras", price: 10000 },
    { id: "cam-basic", name: "Basic HD Camera", category: "Cameras", price: 5000 },
    { id: "cam-ptz", name: "PTZ Remote Camera", category: "Cameras", price: 8000 },
    { id: "snd-mixer", name: "DM3 Digital Audio Mixer", category: "Audio", price: 2500 },
    { id: "snd-qsc", name: "QSC Active Speakers (Pair)", category: "Audio", price: 4500 },
    { id: "snd-mic", name: "Wireless Handheld Mics (Set of 4)", category: "Audio", price: 2000 },
  ];

  // Real bookings, loaded from the FastAPI backend (no more hardcoded samples)
  const [bookingsList, setBookingsList] = useState([]);

  // Client policy: cancellations so far / blacklist
  const [policy, setPolicy] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelPreview, setCancelPreview] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [bookingNotice, setBookingNotice] = useState("");

  const fetchPolicy = async () => {
    try {
      setPolicy(await apiFetch("/bookings/policy/me"));
    } catch (err) {
      console.error("Failed to load cancellation policy status:", err);
    }
  };

  const openCancel = async (booking) => {
    setCancelTarget(booking);
    setCancelReason("");
    setCancelError("");
    setCancelPreview(null);
    try {
      setCancelPreview(await apiFetch(`/bookings/${booking.id}/cancel-preview`));
    } catch (err) {
      setCancelError(err.message);
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      setCancelError("Please tell us why you're cancelling.");
      return;
    }
    setCancelBusy(true);
    setCancelError("");
    try {
      const res = await apiFetch(`/bookings/${cancelTarget.id}/cancel`, {
        method: "POST",
        body: { reason: cancelReason.trim() },
      });
      setBookingNotice(res.message || "Booking cancelled.");
      setCancelTarget(null);
      fetchClientBookings();
      fetchPolicy();
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelBusy(false);
    }
  };

  const downloadContract = async (booking) => {
    try {
      await apiDownload(`/bookings/${booking.id}/contract`, `StreamSync-Contract-BK-${booking.id}.pdf`);
    } catch (err) {
      setBookingNotice(err.message);
    }
  };

  // Map real booking_status enum + tentative flag in notes -> UI status keys
  const mapStatus = (dbStatus, notes) => {
    if (dbStatus === "approved") return "confirmed";
    if (dbStatus === "declined" || dbStatus === "cancelled") return "cancelled";
    if (dbStatus === "completed") return "completed";
    if (dbStatus === "pending" && (notes || "").includes("[TENTATIVE / PENCIL BOOKING]")) {
      return "pencil_booked";
    }
    return "pending";
  };

  // Fetch bookings for the logged-in client via the FastAPI backend.
  // requestIdRef guards against stale/overlapping calls: if two fetches are
  // in flight (e.g. from duplicate auth events on page load), only the
  // result of the LAST one started is allowed to update state — an older
  // call finishing late can no longer stomp a newer, correct result.
  const fetchClientBookings = async () => {
    const thisRequestId = ++bookingsRequestIdRef.current;
    setBookingsLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        if (thisRequestId === bookingsRequestIdRef.current) setBookingsList([]);
        return;
      }

      const response = await fetch("http://127.0.0.1:8000/bookings/mine", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        console.error("Failed to load bookings:", await response.text());
        if (thisRequestId === bookingsRequestIdRef.current) setBookingsList([]);
        return;
      }

      const data = await response.json();

      const formatted = data.map((b) => ({
        id: b.id,
        event_name: b.event_name || "Untitled Event",
        event_type: b.event_type || "Event",
        status: mapStatus(b.status, b.notes),
        dbStatus: b.status,
        start_date: b.event_date || "To be scheduled",
        time: b.start_time && b.end_time ? `${b.start_time} - ${b.end_time}` : "All Day",
        venue: b.venue || "Venue TBD",
        budget: "Quote pending",
        services: [],
        submitted_date: b.created_at ? b.created_at.split("T")[0] : "Recent",
        equipment: Array.isArray(b.booking_equipment)
          ? b.booking_equipment.map((be) => be.equipment?.name).filter(Boolean)
          : [],
        total_price: b.total_amount || 0,
      }));

      if (thisRequestId === bookingsRequestIdRef.current) setBookingsList(formatted);
    } catch (err) {
      console.error(err);
      if (thisRequestId === bookingsRequestIdRef.current) setBookingsList([]);
    } finally {
      if (thisRequestId === bookingsRequestIdRef.current) setBookingsLoading(false);
    }
  };

  // Fetch logged-in user details from Supabase Auth and database.
  // Uses onAuthStateChange instead of a one-shot getSession()/getUser() call,
  // because right after a page load the Supabase client may not have finished
  // restoring the session from storage yet — a one-shot check can randomly
  // see "no session" even though the user is actually logged in. The
  // INITIAL_SESSION / SIGNED_IN events fire once hydration is actually done.
  useEffect(() => {
    const loadForUser = async (user) => {
      if (user) {
        const metadata = user.user_metadata || {};
        let fullName =
          metadata.full_name ||
          metadata.name ||
          (metadata.first_name
            ? `${metadata.first_name} ${metadata.last_name || ""}`.trim()
            : "");

        if (!fullName) {
          const { data: dbUser } = await supabase
            .from("users")
            .select("full_name, first_name, last_name")
            .eq("id", user.id)
            .maybeSingle();

          if (dbUser) {
            fullName =
              dbUser.full_name ||
              `${dbUser.first_name || ""} ${dbUser.last_name || ""}`.trim();
          }
        }

        if (!fullName) {
          fullName = user.email ? user.email.split("@")[0] : "Client";
        }

        const firstName = fullName.split(" ")[0];

        let initials = "U";
        const nameParts = fullName.trim().split(" ").filter(Boolean);
        if (nameParts.length >= 2) {
          initials = `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase();
        } else if (nameParts.length === 1 && nameParts[0].length >= 2) {
          initials = nameParts[0].slice(0, 2).toUpperCase();
        } else if (nameParts.length === 1) {
          initials = nameParts[0][0].toUpperCase();
        }

        setUserData({
          id: user.id,
          fullName,
          firstName,
          email: user.email || "",
          initials,
        });
      }

      // Load real bookings from the backend regardless of name-resolution path above
      fetchClientBookings();
      fetchPolicy();
    };

    // Fires once Supabase has actually finished restoring the session
    // (INITIAL_SESSION) and again on any later sign-in/out.
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      loadForUser(session?.user ?? null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  // Open Edit Equipment Modal
  const handleOpenEditModal = (booking) => {
    setSelectedBookingForEdit(booking);
    setModalEquipments(booking.equipment || []);
  };

  // Toggle Equipment checkbox inside modal
  const toggleModalEquipment = (name) => {
    setModalEquipments((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  // Save changes from Edit Equipment Modal
  // NOTE: still targets a legacy `equipment` column that no longer exists on
  // the real `bookings` table (equipment now lives in `booking_equipment`).
  // Not wired to the FastAPI backend yet — edits here will not persist.
  const handleSaveEquipmentChanges = async () => {
    if (!selectedBookingForEdit) return;
    setUpdatingEquipment(true);

    try {
      const newTotal = modalEquipments.reduce((acc, currName) => {
        const item = editableInventory.find((i) => i.name === currName);
        return acc + (item ? item.price : 8000);
      }, 40000);

      await supabase
        .from("bookings")
        .update({ equipment: modalEquipments })
        .eq("id", selectedBookingForEdit.id);

      setBookingsList((prev) =>
        prev.map((b) =>
          b.id === selectedBookingForEdit.id
            ? { ...b, equipment: modalEquipments, total_price: newTotal }
            : b
        )
      );
      setSelectedBookingForEdit(null);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingEquipment(false);
    }
  };

  // Computed Counts
  const totalCount = bookingsList.length;
  const confirmedCount = bookingsList.filter((b) => b.status === "confirmed").length;
  const pendingOrPencilCount = bookingsList.filter(
    (b) => b.status === "pencil_booked" || b.status === "pending"
  ).length;
  const draftsCount = bookingsList.filter((b) => b.status === "draft").length;

  const navItems = [
    { id: "overview", label: "OVERVIEW", icon: Home },
    { id: "book-service", label: "BOOK SERVICE", icon: CalendarPlus, isAction: true },
    { id: "my-bookings", label: "MY BOOKINGS", icon: BookOpen },
    { id: "billing-payments", label: "BILLING & PAYMENTS", icon: CreditCard },
    { id: "my-profile", label: "MY PROFILE", icon: User },
  ];

  return (
    <div className="min-h-screen font-['Montserrat',sans-serif] bg-[#090b10] text-white flex flex-col">
      {/* --- TOP NAVBAR --- */}
      <header className="w-full bg-[#090b10] px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            className="lg:hidden -ml-1 p-2 rounded-xl text-neutral-300 hover:text-white hover:bg-[#151924] cursor-pointer"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div
            className="flex items-center cursor-pointer shrink-0"
            onClick={() => navigate("/client-main")}
          >
            <img src={logoImage} alt="Logo" className="w-8 h-8 object-contain" />
          </div>
          <span className="text-neutral-700 text-sm hidden sm:inline">|</span>
          <span className="text-[10px] sm:text-xs font-bold text-neutral-400 tracking-[0.16em] uppercase truncate">
            Client Portal
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                 {/* User Profile Info with Dynamic Initials */}
          <div className="flex items-center gap-3.5">
            <div className="text-right hidden md:block">
              <p className="text-xs font-bold leading-tight text-white capitalize">
                {userData.fullName || "Loading..."}
              </p>
              <p className="text-[11px] text-neutral-400 leading-tight mt-0.5">
                {userData.email}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#141823] border border-neutral-800 flex items-center justify-center font-bold text-xs text-red-500 shadow-inner">
              {userData.initials}
            </div>
          </div>

          <button
  onClick={() => setShowLogoutModal(true)}
  className="flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-500 transition cursor-pointer"
>
  <LogOut size={15} />
  <span className="hidden sm:inline">LOGOUT</span>
</button>
        </div>
      </header>

      {/* Red Accent Line below Header */}
      <div className="h-[1.5px] w-full bg-red-600"></div>

      {/* --- MAIN DASHBOARD LAYOUT --- */}
      <div className="flex-1 flex max-w-[1720px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 gap-8">
        {/* --- LEFT SIDEBAR --- */}
        {/* Mobile: dark backdrop behind the slide-in menu */}
        {navOpen && (
          <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden" onClick={() => setNavOpen(false)} />
        )}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-[#090b10] border-r border-[#1b212f] p-4 pt-5 space-y-2.5 overflow-y-auto transition-transform duration-200 lg:static lg:z-auto lg:w-60 lg:max-w-none lg:shrink-0 lg:bg-transparent lg:border-0 lg:p-0 lg:overflow-visible lg:translate-x-0 ${
            navOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between mb-3 lg:hidden">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-500">Menu</span>
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-[#151924] cursor-pointer"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.isAction) {
                    navigate("/client/booking");
                  } else {
                    setActiveTab(item.id);
                  }
                  setNavOpen(false);
                }}
                className={`w-full flex items-center gap-3.5 px-5 py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[#ff0000] text-white shadow-lg shadow-red-600/30"
                    : "bg-[#0f121a]/80 text-neutral-400 hover:text-white hover:bg-[#151924] border border-[#1b212f]"
                }`}
              >
                <item.icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* --- RIGHT CONTENT VIEW --- */}
        <main className="flex-1 min-w-0 pb-36">
          {/* ==================== 1. TAB: OVERVIEW ==================== */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="text-3xl font-black uppercase tracking-wide text-white">
                    Welcome Back, {userData.firstName || "Client"}
                  </h1>
                  <p className="text-neutral-400 text-xs mt-1">
                    Here's an overview of your events and account activity.
                  </p>
                </div>
                {!showGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("streamsync_client_guide_dismissed");
                      setShowGuide(true);
                    }}
                    className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-white border border-[#1b212f] bg-[#0f121a] rounded-xl px-3 py-2 transition cursor-pointer"
                  >
                    <HelpCircle size={14} className="text-red-500" /> Quick Start Guide
                  </button>
                )}
              </div>

              {showGuide && (
                <div className="bg-[#0f121a] border border-[#1b212f] rounded-2xl p-5 relative">
                  <button
                    type="button"
                    aria-label="Dismiss guide"
                    onClick={() => {
                      localStorage.setItem("streamsync_client_guide_dismissed", "1");
                      setShowGuide(false);
                    }}
                    className="absolute top-4 right-4 text-neutral-500 hover:text-white cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                  <div className="flex items-center justify-between gap-2 pr-8 mb-3">
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-red-500">
                      New to StreamSync? How Booking Works
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowFullGuide(true)}
                      className="text-[11px] font-bold text-red-400 hover:text-red-300 underline cursor-pointer shrink-0"
                    >
                      See more →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#090b10] border border-[#1b212f]">
                      <span className="font-bold text-red-500">1. Book Service</span>
                      <p className="text-neutral-400 mt-1">Select a package, date, and venue under Book Service.</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#090b10] border border-[#1b212f]">
                      <span className="font-bold text-red-500">2. Admin Approval</span>
                      <p className="text-neutral-400 mt-1">Track approval status and download your contract in My Bookings.</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#090b10] border border-[#1b212f]">
                      <span className="font-bold text-red-500">3. Pay via QR</span>
                      <p className="text-neutral-400 mt-1">Upload your 50% downpayment proof within 48 hours under Billing & Payments.</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#090b10] border border-[#1b212f]">
                      <span className="font-bold text-red-500">4. Event Ready</span>
                      <p className="text-neutral-400 mt-1">Receive confirmation and ask the AI Chatbot anytime for help.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Upper Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-[#0f121a] border border-[#1b212f] rounded-2xl p-6 flex items-center gap-5 min-h-[110px]">
                  <div className="w-14 h-14 rounded-2xl bg-[#141b2b] border border-[#202b45] text-blue-500 flex items-center justify-center shrink-0">
                    <Calendar size={24} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black leading-none text-white">
                      {bookingsList.filter((b) => b.status === "confirmed" || b.status === "pending" || b.status === "pencil_booked").length}
                    </h2>
                    <p className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest mt-1.5">
                      Active Bookings
                    </p>
                  </div>
                </div>

                <div className="bg-[#0f121a] border border-[#1b212f] rounded-2xl p-6 flex items-center gap-5 min-h-[110px]">
                  <div className="w-14 h-14 rounded-2xl bg-[#122320] border border-[#1b3a33] text-emerald-500 flex items-center justify-center shrink-0">
                    <CheckCircle2 size={24} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black leading-none text-white">
                      {bookingsList.filter((b) => b.status === "completed").length}
                    </h2>
                    <p className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest mt-1.5">
                      Past Events
                    </p>
                  </div>
                </div>

                <div className="bg-[#0f121a] border border-[#1b212f] rounded-2xl p-6 flex items-center gap-5 min-h-[110px]">
                  <div className="w-14 h-14 rounded-2xl bg-[#261f18] border border-[#3f3020] text-amber-500 flex items-center justify-center shrink-0">
                    <Clock size={24} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black leading-none text-white">{pendingOrPencilCount}</h2>
                    <p className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest mt-1.5">
                      Pending Quotes
                    </p>
                  </div>
                </div>
              </div>

              {/* Lower Grid: Recent Bookings & Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6 bg-[#0f121a] border border-[#1b212f] rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-white">
                      Recent Bookings
                    </h3>
                    <button
                      onClick={() => setActiveTab("my-bookings")}
                      className="text-xs font-bold text-red-600 hover:text-red-500 transition cursor-pointer"
                    >
                      View All →
                    </button>
                  </div>

                  <div className="space-y-4">
                    {bookingsList.length === 0 && (
                      <p className="text-xs text-neutral-500">No bookings yet.</p>
                    )}
                    {bookingsList.slice(0, 2).map((booking) => (
                      <div key={booking.id} className="bg-[#0b0e14] border border-[#1a202e] rounded-xl p-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-white">
                            {booking.event_name}
                          </h4>
                          <span className="bg-[#0e241c] text-[#22c55e] border border-[#144231] text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize">
                            {booking.status.replace("_", " ")}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500 -mt-1 font-mono">BK-{booking.id}</p>
                        <div className="flex items-center gap-5 text-xs text-neutral-400 pt-1">
                          <span className="flex items-center gap-1.5">
                            <Calendar size={13} className="text-neutral-500" /> {booking.start_date}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Video size={13} className="text-neutral-500" /> {booking.event_type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6 bg-[#0f121a] border border-[#1b212f] rounded-2xl p-6">
                  <h3 className="text-xs font-black uppercase tracking-wider text-white mb-5">
                    Quick Actions
                  </h3>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <button
                      onClick={() => setActiveTab("my-bookings")}
                      className="group bg-[#0b0e14] border border-[#1a202e] hover:border-red-600/60 p-6 rounded-xl text-center flex flex-col items-center justify-center transition-all cursor-pointer min-h-[120px]"
                    >
                      <FileText size={20} className="text-red-600 mb-2 transition-transform group-hover:scale-110" />
                      <span className="text-xs font-bold text-white block">My Bookings</span>
                      <span className="text-[10px] text-neutral-500 block mt-1">
                        View and manage events
                      </span>
                    </button>

                    <button
                      onClick={() => navigate("/client/booking")}
                      className="group bg-[#0b0e14] border border-[#1a202e] hover:border-red-600/60 p-6 rounded-xl text-center flex flex-col items-center justify-center transition-all cursor-pointer min-h-[120px]"
                    >
                      <Calendar size={20} className="text-red-600 mb-2 transition-transform group-hover:scale-110" />
                      <span className="text-xs font-bold text-white block">Book Now</span>
                      <span className="text-[10px] text-neutral-500 block mt-1">
                        Schedule your next livestream
                      </span>
                    </button>
                  </div>

                  <button
                    onClick={() => setActiveTab("billing-payments")}
                    className="w-full group bg-[#0b0e14] border border-[#1a202e] hover:border-red-600/60 p-5 rounded-xl text-center flex flex-col items-center justify-center transition-all cursor-pointer"
                  >
                    <CreditCard size={20} className="text-red-600 mb-1.5 transition-transform group-hover:scale-110" />
                    <span className="text-xs font-bold text-white block">
                      Billing & Payments
                    </span>
                    <span className="text-[10px] text-neutral-500 block mt-1">
                      Manage invoices and pay online
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. TAB: MY BOOKINGS ==================== */}
          {activeTab === "my-bookings" && (
            <div className="w-full space-y-6">
              <div>
                <h1 className="text-3xl font-black tracking-wide uppercase text-white mb-1">
                  My Bookings
                </h1>
                <p className="text-xs text-neutral-400">
                  Track and manage your livestream service bookings
                </p>
              </div>

              {bookingNotice && (
                <div className="bg-[#0f121a] border border-[#1b212f] rounded-2xl p-4 text-xs text-neutral-300 flex items-start justify-between gap-3">
                  <span>{bookingNotice}</span>
                  <button type="button" onClick={() => setBookingNotice("")} className="text-neutral-500 hover:text-white">
                    <X size={14} />
                  </button>
                </div>
              )}

              {policy && (policy.is_blacklisted || policy.cancellation_count > 0) && (
                <div
                  className={`rounded-2xl p-4 text-xs flex items-start gap-3 border ${
                    policy.is_blacklisted
                      ? "bg-red-950/30 border-red-800/50 text-red-300"
                      : "bg-amber-950/20 border-amber-800/40 text-amber-300"
                  }`}
                >
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <p>
                    {policy.is_blacklisted
                      ? policy.message
                      : `You have ${policy.cancellation_count} of ${policy.cancellation_limit} allowed cancellations. ` +
                        `Bookings released for a missed downpayment also count. At ${policy.cancellation_limit}, new bookings are blocked.`}
                  </p>
                </div>
              )}

              {/* Status Guide */}
              <div className="bg-[#0f121a] border border-[#1b212f] p-5 rounded-2xl">
                <p className="text-[10px] font-bold tracking-widest uppercase text-neutral-500 mb-3">
                  Booking Status Guide
                </p>
                <div className="flex flex-wrap items-center gap-6 text-xs text-neutral-400">
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-600"></div> Confirmed
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-500"></div> Pending
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-orange-500"></div> Pencil Book
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-neutral-500"></div> Draft
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div> Completed
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-neutral-800"></div> Cancelled
                  </span>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-[#0f121a] border border-[#1b212f] rounded-2xl p-5">
                  <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold mb-1">
                    Total Bookings
                  </p>
                  <p className="text-2xl font-black text-white">{totalCount}</p>
                </div>

                <div className="bg-[#0f121a] border border-[#1b212f] border-l-4 border-l-red-600 rounded-2xl p-5">
                  <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold mb-1">
                    Confirmed
                  </p>
                  <p className="text-2xl font-black text-red-500">{confirmedCount}</p>
                </div>

                <div className="bg-[#0f121a] border border-[#1b212f] border-l-4 border-l-amber-500 rounded-2xl p-5">
                  <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold mb-1">
                    Pencil / Pending
                  </p>
                  <p className="text-2xl font-black text-amber-500">{pendingOrPencilCount}</p>
                </div>

                <div className="bg-[#0f121a] border border-[#1b212f] border-l-4 border-l-neutral-600 rounded-2xl p-5">
                  <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold mb-1">
                    Drafts
                  </p>
                  <p className="text-2xl font-black text-neutral-400">{draftsCount}</p>
                </div>
              </div>

              {/* Bookings List Cards */}
              <div className="space-y-4">
                {bookingsLoading && (
                  <p className="text-neutral-500 text-sm">Loading your bookings...</p>
                )}

                {!bookingsLoading && bookingsList.length === 0 && (
                  <div className="bg-[#0f121a] border border-[#1b212f] rounded-2xl p-5 sm:p-8 text-center text-neutral-400 text-sm">
                    You don't have any bookings yet.
                  </div>
                )}

                {bookingsList.map((booking) => (
                  <div
                    key={booking.id}
                    className={`bg-[#0f121a] border border-[#1b212f] rounded-2xl p-6 md:p-7 transition-all ${
                      booking.status === "draft" ? "opacity-75 hover:opacity-100" : ""
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                      <div>
                        <h3 className="text-lg font-black text-white uppercase tracking-wider mb-2">
                          {booking.event_name}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="bg-[#141926] text-neutral-300 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border border-[#232b3d]">
                            {booking.event_type}
                          </span>
                          {booking.status === "pencil_booked" && (
                            <span className="bg-amber-950/30 text-amber-500 border border-amber-900/40 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest">
                              Tentative Hold
                            </span>
                          )}
                        </div>
                      </div>
                      <div>
                        {booking.status === "confirmed" && (
                          <span className="bg-red-950/40 text-red-500 border border-red-800/50 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            Confirmed
                          </span>
                        )}
                        {(booking.status === "pending") && (
                          <span className="bg-orange-950/40 text-orange-400 border border-orange-800/50 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            Pending
                          </span>
                        )}
                        {booking.status === "pencil_booked" && (
                          <span className="bg-amber-950/40 text-amber-500 border border-amber-800/50 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            Pencil Book
                          </span>
                        )}
                        {booking.status === "completed" && (
                          <span className="bg-blue-950/40 text-blue-500 border border-blue-800/50 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            Completed
                          </span>
                        )}
                        {booking.status === "cancelled" && (
                          <span className="bg-neutral-800 text-neutral-400 border border-neutral-700 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            Cancelled
                          </span>
                        )}
                        {booking.status === "draft" && (
                          <span className="bg-neutral-800 text-neutral-400 border border-neutral-700 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            Draft
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-4 border-y border-[#181f2e] mb-5">
                      <div>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                          <Calendar size={12} className="text-red-500" /> Date
                        </p>
                        <p className="text-sm font-bold text-white">{booking.start_date}</p>
                      </div>

                      <div>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                          <Clock size={12} className="text-red-500" /> Time
                        </p>
                        <p className="text-sm font-bold text-white">{booking.time}</p>
                      </div>

                      <div>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                          <MapPin size={12} className="text-red-500" /> Location
                        </p>
                        <p className="text-sm font-bold text-white truncate">{booking.venue}</p>
                      </div>

                      <div>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                          <span className="text-red-500 font-bold">₱</span> Budget
                        </p>
                        <p className="text-sm font-bold text-white">{booking.budget}</p>
                      </div>
                    </div>

                    <div className="mb-6">
                      <p className="text-[10px] text-neutral-500 uppercase tracking-widest mb-2 font-bold">
                        Equipment:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {booking.equipment.length === 0 && (
                          <span className="text-[10px] text-neutral-600 italic">No equipment on file</span>
                        )}
                        {booking.equipment.map((eq, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] font-bold border border-[#20293d] bg-[#090b10] rounded-md px-3 py-1 text-neutral-300 uppercase tracking-wider"
                          >
                            {eq}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between pt-2 gap-4">
                      <p className="text-xs text-neutral-500">
                        {booking.status === "draft" ? "Last Saved:" : "Submitted:"} {booking.submitted_date}
                      </p>

                      <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                        <button
                          type="button"
                          className="flex-1 sm:flex-none bg-[#ff0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider py-2.5 px-5 rounded-xl transition cursor-pointer shadow-md shadow-red-600/30"
                        >
                          View Details
                        </button>

                        {/* Edit Package button opens Edit Equipment Modal */}
                        {booking.status !== "completed" && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(booking)}
                            className="flex-1 sm:flex-none bg-[#1442bb] hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider py-2.5 px-5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Edit2 size={13} />
                            <span>Edit Package</span>
                          </button>
                        )}

                        {booking.status === "pencil_booked" && (
                          <button
                            type="button"
                            className="flex-1 sm:flex-none bg-amber-600 hover:bg-amber-700 text-white text-xs font-black uppercase tracking-wider py-2.5 px-5 rounded-xl transition cursor-pointer"
                          >
                            Finalize & Submit
                          </button>
                        )}

                        {booking.status === "completed" && (
                          <button
                            type="button"
                            className="flex-1 sm:flex-none bg-[#141926] hover:bg-[#1f2638] text-neutral-300 border border-[#232b3d] text-xs font-black uppercase tracking-wider py-2.5 px-5 rounded-xl transition cursor-pointer"
                          >
                            Book Again
                          </button>
                        )}

                        {["confirmed", "completed"].includes(booking.status) && (
                          <button
                            type="button"
                            onClick={() => downloadContract(booking)}
                            className="flex-1 sm:flex-none bg-[#090b10] hover:bg-neutral-800 text-neutral-300 hover:text-white border border-[#1b212f] text-xs font-bold uppercase tracking-wider py-2.5 px-5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Download size={13} /> Contract
                          </button>
                        )}

                        {["pending", "pencil_booked", "confirmed"].includes(booking.status) && (
                          <button
                            type="button"
                            onClick={() => openCancel(booking)}
                            className="flex-1 sm:flex-none bg-[#090b10] hover:bg-neutral-800 text-neutral-400 hover:text-white border border-[#1b212f] text-xs font-bold uppercase tracking-wider py-2.5 px-5 rounded-xl transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Need Help Box */}
              <div className="mt-10 bg-[#ff0000] rounded-2xl p-4 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-red-950/40">
                <div>
                  <h3 className="text-lg font-black text-white uppercase tracking-wider mb-1">
                    Need Help?
                  </h3>
                  <p className="text-xs text-red-100 max-w-xl leading-relaxed">
                    Have questions about your booking or need to make changes? Our team is here to help you every step of the way.
                  </p>
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
                  <button
                    type="button"
                    className="flex-1 md:flex-none bg-white text-red-600 hover:bg-neutral-100 font-black text-xs uppercase tracking-wider py-3 px-6 rounded-xl transition cursor-pointer shadow"
                  >
                    Contact Support
                  </button>
                  <button
                    type="button"
                    className="flex-1 md:flex-none bg-red-900 hover:bg-red-950 text-white font-black text-xs uppercase tracking-wider py-3 px-6 rounded-xl transition cursor-pointer"
                  >
                    View FAQs
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 3. TAB: BILLING & PAYMENTS ==================== */}
{activeTab === "billing-payments" && (
  <BillingPayments />
)}

          {/* ==================== 4. TAB: MY PROFILE ==================== */}
{activeTab === "my-profile" && (
  <ClientProfile onRequestLogout={() => setShowLogoutModal(true)} />
)}
        </main>
      </div>

      {/* --- EDIT EQUIPMENT MODAL --- */}
      {selectedBookingForEdit && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-start sm:items-center justify-center overflow-y-auto p-4">
          <div className="w-full max-w-xl bg-[#0e121a] border border-[#20293d] rounded-2xl overflow-hidden shadow-2xl text-white font-['Montserrat',sans-serif] animate-in fade-in zoom-in duration-200">
            <div className="p-6 text-center border-b border-[#1b212f] relative">
              <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#142340] border border-[#223963] text-blue-400 flex items-center justify-center">
                <Edit2 size={20} />
              </div>
              <h3 className="text-lg font-black uppercase tracking-wider text-white">
                Edit Equipment
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Add or remove equipment from your booking. Admin will review and update your quotation.
              </p>
              <button
                type="button"
                onClick={() => setSelectedBookingForEdit(null)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full border border-neutral-700 bg-black/40 text-neutral-400 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="bg-[#090b10] border border-[#1b212f] rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest block mb-1">
                    Current Booking
                  </span>
                  <h4 className="text-sm font-extrabold text-white">
                    {selectedBookingForEdit.event_name}
                  </h4>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    {modalEquipments.length} equipment items
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block bg-[#0e241c] text-[#22c55e] border border-[#144231] text-[9px] font-black px-2 py-0.5 rounded-full mb-1 uppercase tracking-wider">
                    Downpayment Paid
                  </span>
                  <p className="text-lg font-black text-white">
                    ₱{(selectedBookingForEdit.total_price || 0).toLocaleString()}
                  </p>
                  <span className="text-[9px] text-neutral-500 block uppercase">
                    Current Total
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400 block mb-2">
                  Select Equipment (Check/Uncheck to add/remove)
                </label>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {editableInventory.map((item) => {
                    const isSelected = modalEquipments.includes(item.name);
                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleModalEquipment(item.name)}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          isSelected
                            ? "bg-[#10192e] border-blue-600/80 text-white shadow-md shadow-blue-950/30"
                            : "bg-[#090b10] border-[#1b212f] text-neutral-400 hover:border-neutral-700"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center border ${
                              isSelected
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-neutral-700 bg-transparent"
                            }`}
                          >
                            {isSelected && <Check size={11} />}
                          </div>
                          <span className="text-xs font-bold text-white">
                            {item.name}
                          </span>
                        </div>
                        <span className="text-xs font-black text-neutral-200 font-mono">
                          ₱{item.price.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-[#1b212f] flex items-center gap-3 bg-[#090b10]">
              <button
                type="button"
                onClick={() => setSelectedBookingForEdit(null)}
                className="w-1/2 py-3 rounded-xl border border-[#1b212f] text-neutral-400 hover:text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingEquipment}
                onClick={handleSaveEquipmentChanges}
                className="w-1/2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-lg shadow-blue-600/30 disabled:opacity-50"
              >
                {updatingEquipment ? "Saving Changes..." : "Submit Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel booking modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-start sm:items-center justify-center overflow-y-auto p-4">
          <div className="w-full max-w-md bg-[#0e121a] border border-[#1b212f] rounded-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-[#1b212f] pb-3">
              <h3 className="text-xs font-black uppercase tracking-wider">Cancel Booking</h3>
              <button type="button" onClick={() => setCancelTarget(null)} className="text-neutral-500 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <p className="text-sm font-bold">{cancelTarget.event_name}</p>
            <p className="text-xs text-neutral-400">{cancelTarget.start_date}</p>

            {cancelPreview ? (
              <div className="bg-[#090b10] border border-[#1b212f] rounded-xl p-4 text-xs space-y-1.5 text-neutral-300">
                <p>
                  Refund: <strong className="text-white">{peso(cancelPreview.refund_amount)}</strong>
                </p>
                <p className="text-neutral-500">{cancelPreview.rule}</p>
                <p className={cancelPreview.will_blacklist ? "text-red-400 font-bold" : "text-amber-400"}>
                  This will be cancellation {cancelPreview.count_after} of {cancelPreview.cancellation_limit}.
                  {cancelPreview.will_blacklist
                    ? " Your account will be blocked from making new bookings."
                    : ""}
                </p>
              </div>
            ) : (
              !cancelError && <p className="text-xs text-neutral-500">Checking refund...</p>
            )}

            <textarea
              rows={3}
              placeholder="Reason for cancelling *"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full bg-[#090b10] border border-[#1e2638] rounded-xl px-4 py-3 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-red-600 resize-none"
            />
            {cancelError && <p className="text-[11px] font-bold text-red-500">{cancelError}</p>}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-[#1b212f] text-neutral-400 hover:text-white text-xs font-bold uppercase"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancelBusy}
                onClick={confirmCancel}
                className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider disabled:opacity-50"
              >
                {cancelBusy ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

     {/* Floating Red Chat Button (Hidden if dismissed) */}
{!isChatbotDismissed && (
  <button
    onClick={() => setIsChatOpen(!isChatOpen)}
    title="Open LSM Assistant"
    className="fixed bottom-8 right-8 bg-[#ff0000] hover:bg-red-700 text-white p-4 rounded-full shadow-[0_0_18px_rgba(255,0,0,0.45)] transition-all z-50 cursor-pointer"
  >
    <MessageSquare size={24} />
  </button>
)}

{/* Movable Chatbot Modal */}
{!isChatbotDismissed && (
  <ChatbotModal
    isOpen={isChatOpen}
    onClose={() => setIsChatOpen(false)}
    onDismissCompletely={() => {
      setIsChatOpen(false);
      setIsChatbotDismissed(true);
    }}
  />
)}

{/* Subtle restore button if dismissed */}
{isChatbotDismissed && (
  <button
    onClick={() => {
      setIsChatbotDismissed(false);
      setIsChatOpen(true);
    }}
    className="fixed bottom-4 right-4 bg-[#11141c] hover:bg-neutral-800 text-neutral-400 text-[10px] font-bold px-3 py-1.5 rounded-full border border-neutral-800 transition cursor-pointer z-40"
  >
    + Show Assistant
  </button>
)}

      {/* --- LOGOUT CONFIRMATION MODAL (Matching Screenshot) --- */}
{showLogoutModal && (
  <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-start sm:items-center justify-center overflow-y-auto p-4">
    <div className="w-full max-w-sm bg-black border-2 border-red-600/80 rounded-2xl p-4 sm:p-7 text-center shadow-[0_0_25px_rgba(255,0,0,0.25)] animate-in fade-in zoom-in duration-150">
      <h3 className="text-base font-bold text-white mb-6">
        Are you sure you want to log-out?
      </h3>

      <div className="flex items-center justify-center gap-4">
        <button
          onClick={handleLogout}
          className="w-24 py-2.5 rounded-xl bg-[#4b5563] hover:bg-[#374151] text-white text-sm font-semibold transition cursor-pointer"
        >
          Yes
        </button>
        <button
          onClick={() => setShowLogoutModal(false)}
          className="w-24 py-2.5 rounded-xl bg-[#4b5563] hover:bg-[#374151] text-white text-sm font-semibold transition cursor-pointer"
        >
          No
        </button>
      </div>
    </div>
  </div>
)}

      {/* ==================== CLIENT USER GUIDE MODAL (Appendix 5) ==================== */}
      {showFullGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowFullGuide(false)}
        >
          <div
            className="bg-[#0f121a] border border-[#1b212f] rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1b212f]">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-red-500">
                  StreamSync Manual
                </p>
                <h2 className="text-lg font-black uppercase tracking-wide text-white">
                  Client User Guide
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowFullGuide(false)}
                aria-label="Close guide"
                className="text-neutral-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs text-neutral-300 leading-relaxed">
              <div className="bg-[#090b10] border border-[#1b212f] rounded-xl p-4 space-y-1.5">
                <h3 className="text-white font-bold uppercase tracking-wider text-[11px]">
                  Portal Navigation
                </h3>
                <p><strong className="text-white">Overview:</strong> Shows booking stats, recent bookings, and quick actions.</p>
                <p><strong className="text-white">Book Service:</strong> Opens the interactive Booking Form for packages, equipment, and quotations.</p>
                <p><strong className="text-white">My Bookings:</strong> Manage pending, pencil-booked, confirmed, completed, or cancelled events.</p>
                <p><strong className="text-white">Billing &amp; Payments:</strong> Submit 50% downpayment or balance proofs and view invoices.</p>
                <p><strong className="text-white">My Profile:</strong> Update your personal details, avatar (max 5 MB), and password.</p>
              </div>

              <div className="bg-[#090b10] border border-[#1b212f] rounded-xl p-4 space-y-1.5">
                <h3 className="text-red-500 font-bold uppercase tracking-wider text-[11px]">
                  1. Booking a Service Step-by-Step
                </h3>
                <p><strong className="text-white">AI Equipment Suggester (Optional):</strong> Click <em>AI Suggester</em> at the top of the form for tailored gear recommendations based on Event Type and Attendees.</p>
                <p><strong className="text-white">Event Details:</strong> Enter Event Name, Type, Client Type, Dates/Times, Attendees, and Venue (use autocomplete or <em>Pin on map</em> to calculate road distance and delivery fee).</p>
                <p><strong className="text-white">Services &amp; Equipment:</strong> Pick a Pre-Configured Package or click <em>+ Browse Full Catalog</em>. StreamSync checks stock conflicts automatically.</p>
                <p><strong className="text-white">Review Quotation &amp; Submit:</strong> Check itemized pricing, transport fee, and any 10% Loyalty Discount. Agree to the Cancellation Policy and click <em>Submit Request</em> (or <em>Pencil Book</em> for a tentative hold).</p>
              </div>

              <div className="bg-[#090b10] border border-[#1b212f] rounded-xl p-4 space-y-1.5">
                <h3 className="text-red-500 font-bold uppercase tracking-wider text-[11px]">
                  2. Managing Bookings (My Bookings)
                </h3>
                <p><strong className="text-white">Statuses:</strong> <em>Pending</em> (awaiting admin review), <em>Pencil Book</em> (tentative hold — click <em>Finalize &amp; Submit</em> when ready), <em>Confirmed</em> (approved), <em>Completed</em>, and <em>Cancelled</em>.</p>
                <p><strong className="text-white">Actions:</strong> Click <em>View Details</em>, <em>Edit Package</em> (on non-completed bookings), <em>Contract</em> (download PDF on Confirmed/Completed bookings), or <em>Cancel</em> (review refund eligibility before confirming).</p>
              </div>

              <div className="bg-[#090b10] border border-[#1b212f] rounded-xl p-4 space-y-1.5">
                <h3 className="text-red-500 font-bold uppercase tracking-wider text-[11px]">
                  3. Billing &amp; Payments
                </h3>
                <p>Once a booking is <strong className="text-white">Approved</strong>, you have <strong className="text-white">48 hours</strong> to submit your <strong className="text-white">50% Downpayment</strong> proof (otherwise the booking is automatically cancelled and counted toward the 3-cancellation limit).</p>
                <p>Click <em>Pay Downpayment</em> (or <em>Pay Balance</em> on or before event day once downpayment is verified), choose <strong className="text-white">GCash, Maya, or BDO</strong>, enter the Reference Number and/or upload a receipt screenshot (JPG/PNG/WEBP, max 5 MB), and track status via <em>View Invoice</em>.</p>
              </div>

              <div className="bg-[#090b10] border border-[#1b212f] rounded-xl p-4 space-y-1.5">
                <h3 className="text-red-500 font-bold uppercase tracking-wider text-[11px]">
                  4. Loyalty Program &amp; 24/7 Assistant
                </h3>
                <p><strong className="text-white">Loyalty Discount:</strong> Complete <strong className="text-white">3 confirmed bookings</strong> (approved + verified downpayment) to unlock <strong className="text-white">10% off</strong> future bookings.</p>
                <p><strong className="text-white">LSM Assistant:</strong> Click the red chat icon at the bottom-right anytime for instant answers about packages, pricing, and booking steps.</p>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-[#1b212f] flex justify-end">
              <button
                type="button"
                onClick={() => setShowFullGuide(false)}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDashboard;
