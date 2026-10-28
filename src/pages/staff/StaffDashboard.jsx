import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import {
  Sun,
  Moon,
  LogOut,
  Home,
  CalendarDays,
  ClipboardList,
  Wrench,
  Menu,
  X,
} from "lucide-react";
import logoImage from "../../assets/livestream-logo.png";

import StaffOverview from "./StaffOverview";
import SchedulingManagement from "./SchedulingManagement";
import EquipmentChecklist from "./EquipmentChecklist";
import StaffMaintenance from "./StaffMaintenance";

const StaffDashboard = () => {
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [navOpen, setNavOpen] = useState(false); // mobile menu
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Dynamic logged-in staff user state
  const [staffData, setStaffData] = useState({
    fullName: "Staff Member",
    email: "staff@livestreammanila.ph",
    initials: "SM",
  });

  useEffect(() => {
    const fetchStaffProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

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
          fullName = user.email ? user.email.split("@")[0] : "Staff Member";
        }

        let initials = "SM";
        const parts = fullName.trim().split(" ").filter(Boolean);
        if (parts.length >= 2) {
          initials = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
        } else if (parts[0]) {
          initials = parts[0].slice(0, 2).toUpperCase();
        }

        setStaffData({
          fullName,
          email: user.email || "staff@livestreammanila.ph",
          initials,
        });
      }
    };

    fetchStaffProfile();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const navItems = [
    { id: "overview", label: "OVERVIEW", icon: Home },
    { id: "scheduling", label: "AVAILABILITY MANAGER", icon: CalendarDays },
    { id: "inventory", label: "INVENTORY", icon: ClipboardList },
    { id: "maintenance", label: "MAINTENANCE", icon: Wrench },
  ];

  return (
    <div className="min-h-screen font-['Montserrat',sans-serif] bg-[#090b10] text-white flex flex-col">
      {/* Top Navbar */}
      <header className="w-full bg-[#090b10] px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex items-center justify-between gap-3 border-b border-neutral-900 sticky top-0 z-40">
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
            onClick={() => navigate("/")}
          >
            <img src={logoImage} alt="Logo" className="w-8 h-8 object-contain" />
          </div>
          <span className="text-neutral-700 text-sm hidden sm:inline">|</span>
          <span className="text-[10px] sm:text-xs font-bold text-neutral-400 tracking-[0.16em] uppercase truncate">
            Staff Portal
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                 {/* User Profile Pill */}
          <div className="flex items-center gap-3.5">
            <div className="text-right hidden md:block">
              <p className="text-xs font-bold leading-tight text-white capitalize">
                {staffData.fullName}
              </p>
              <p className="text-[11px] text-neutral-400 leading-tight mt-0.5">
                {staffData.email}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#141823] border border-neutral-800 flex items-center justify-center font-bold text-xs text-red-500 shadow-inner">
              {staffData.initials}
            </div>
          </div>

          {/* Logout Trigger */}
          <button
            onClick={() => setShowLogoutModal(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-500 transition cursor-pointer"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">LOGOUT</span>
          </button>
        </div>
      </header>

      {/* Red Accent Separator */}
      <div className="h-[1.5px] w-full bg-red-600"></div>

      {/* Main Dashboard Layout */}
      <div className="flex-1 flex max-w-[1720px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 gap-8">
        {/* Left Sidebar */}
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
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setNavOpen(false);
                }}
                className={`w-full flex items-center gap-3.5 px-5 py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[#ff0000] text-white shadow-lg shadow-red-600/30"
                    : "bg-[#0f121a]/80 text-neutral-400 hover:text-white hover:bg-[#151924] border border-[#1b212f]"
                }`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right Content */}
        <main className="flex-1 min-w-0">
          {activeTab === "overview" && (
            <StaffOverview
              setActiveTab={setActiveTab}
              staffName={staffData.fullName}
            />
          )}
          {activeTab === "scheduling" && <SchedulingManagement />}
          {activeTab === "inventory" && <EquipmentChecklist />}
          {activeTab === "maintenance" && <StaffMaintenance />}
        </main>
      </div>

      {/* Logout Confirmation Modal */}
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
    </div>
  );
};

export default StaffDashboard;