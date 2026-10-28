import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import {
  Sun,
  Moon,
  LogOut,
  LayoutDashboard,
  CalendarDays,
  Boxes,
  Wrench,
  Briefcase,
  FileText,
  Users,
  CreditCard,
  BarChart3,
  UserCog,
  Bot,
  Menu,
  X,
} from "lucide-react";
import logoImage from "../../assets/livestream-logo.png";

// Admin Subcomponents
import AdminOverview from "./AdminOverview";
import ManageBookings from "./ManageBookings";
import Inventory from "./Inventory";
import Maintenance from "./Maintenance";
import Services from "./Services";
import StaffDeployment from "./StaffDeployment";
import AdminBilling from "./AdminBilling";
import Analytics from "./Analytics";
import UserAccounts from "./UserAccounts";
import ChatbotConfig from "./ChatbotConfig";
import Reports from "./Reports";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [navOpen, setNavOpen] = useState(false); // mobile menu
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Authenticated Admin User Details
  const [adminData, setAdminData] = useState({
    fullName: "Administrator",
    email: "admin@livestreammanila.ph",
  });

  useEffect(() => {
    const fetchAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const meta = user.user_metadata || {};
        const name = meta.full_name || meta.name || "Administrator";
        setAdminData({
          fullName: name,
          email: user.email || "admin@livestreammanila.ph",
        });
      }
    };
    fetchAdmin();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const navItems = [
    { id: "overview", label: "OVERVIEW", icon: LayoutDashboard },
    { id: "bookings", label: "MANAGE BOOKINGS", icon: CalendarDays },
    { id: "inventory", label: "INVENTORY", icon: Boxes },
    { id: "maintenance", label: "MAINTENANCE", icon: Wrench },
    { id: "services", label: "SERVICES", icon: Briefcase },
    { id: "staff", label: "STAFF DEPLOYMENT", icon: Users },
    { id: "billing", label: "BILLING & PAYMENTS", icon: CreditCard },
    { id: "analytics", label: "ANALYTICS", icon: BarChart3 },
    { id: "reports", label: "REPORTS", icon: FileText },
    { id: "users", label: "USER ACCOUNTS", icon: UserCog },
    { id: "chatbot", label: "CHATBOT CONFIG", icon: Bot },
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
            Admin Portal
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                 {/* Admin Info Pill */}
          <div className="text-right hidden md:block">
            <p className="text-xs font-bold leading-tight text-white capitalize">
              {adminData.fullName}
            </p>
            <p className="text-[11px] text-neutral-400 leading-tight mt-0.5">
              {adminData.email}
            </p>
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
          className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-[#090b10] border-r border-[#1b212f] p-4 pt-5 space-y-2 overflow-y-auto transition-transform duration-200 lg:static lg:z-auto lg:w-64 lg:max-w-none lg:shrink-0 lg:bg-transparent lg:border-0 lg:p-0 lg:overflow-visible lg:translate-x-0 ${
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
                className={`w-full flex items-center gap-3.5 px-5 py-3 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[#ff0000] text-white shadow-lg shadow-red-600/30"
                    : "bg-[#0f121a]/80 text-neutral-400 hover:text-white hover:bg-[#151924] border border-[#1b212f]"
                }`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right Scrollable Content */}
        <main className="flex-1 min-w-0">
          {activeTab === "overview" && <AdminOverview setActiveTab={setActiveTab} />}
          {activeTab === "bookings" && <ManageBookings />}
          {activeTab === "inventory" && <Inventory />}
          {activeTab === "maintenance" && <Maintenance />}
          {activeTab === "services" && <Services />}
          {activeTab === "staff" && <StaffDeployment />}
          {activeTab === "billing" && <AdminBilling />}
          {activeTab === "analytics" && <Analytics />}
          {activeTab === "reports" && <Reports />}
          {activeTab === "users" && <UserAccounts />}
          {activeTab === "chatbot" && <ChatbotConfig />}
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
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

export default AdminDashboard;