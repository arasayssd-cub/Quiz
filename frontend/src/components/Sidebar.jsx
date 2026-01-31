import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Calendar,
  FileText,
  StickyNote,
  Tags,
  Download,
  LogOut,
  Menu,
  X,
  Wallet
} from "lucide-react";
import { Button } from "./ui/button";

const navItems = [
  { path: "/", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/entrate", icon: TrendingUp, label: "Entrate" },
  { path: "/spese", icon: TrendingDown, label: "Spese" },
  { path: "/risparmio", icon: PiggyBank, label: "Risparmio" },
  { path: "/budget-annuale", icon: Calendar, label: "Budget Annuale" },
  { path: "/bollette", icon: FileText, label: "Bollette" },
  { path: "/note", icon: StickyNote, label: "Note" },
  { path: "/categorie", icon: Tags, label: "Categorie" },
  { path: "/export", icon: Download, label: "Esporta" },
];

export default function Sidebar({ onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const NavItem = ({ item }) => {
    const isActive = location.pathname === item.path;
    const Icon = item.icon;

    return (
      <NavLink
        to={item.path}
        onClick={() => setMobileOpen(false)}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
          isActive
            ? "bg-[#FFD700] text-black font-semibold shadow-[0_0_15px_rgba(255,215,0,0.3)]"
            : "text-[#94A3B8] hover:bg-[#2F4F4F] hover:text-white"
        }`}
        data-testid={`nav-${item.path.replace("/", "") || "dashboard"}`}
      >
        <Icon size={20} />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#1A2626] border-b border-[#FFD700]/15 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFD700] flex items-center justify-center">
            <Wallet className="text-black" size={20} />
          </div>
          <span className="font-bold text-lg text-white font-['Outfit']">Bilancio</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="text-[#FFD700] hover:bg-[#FFD700]/10"
          data-testid="mobile-menu-toggle"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </Button>
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="lg:hidden fixed left-0 top-0 bottom-0 w-72 bg-[#1A2626] border-r border-[#FFD700]/15 z-50 overflow-y-auto pt-20"
          >
            <nav className="p-4 flex flex-col gap-2">
              {navItems.map((item) => (
                <NavItem key={item.path} item={item} />
              ))}
            </nav>
            <div className="p-4 mt-auto border-t border-[#FFD700]/15">
              <Button
                variant="ghost"
                onClick={onLogout}
                className="w-full justify-start gap-3 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                data-testid="logout-btn"
              >
                <LogOut size={20} />
                Esci
              </Button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-64 bg-[#1A2626] border-r border-[#FFD700]/15 flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-[#FFD700]/15">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#FFD700] flex items-center justify-center shadow-[0_0_20px_rgba(255,215,0,0.3)]">
              <Wallet className="text-black" size={24} />
            </div>
            <div>
              <h1 className="font-bold text-xl text-white font-['Outfit']">Bilancio</h1>
              <p className="text-xs text-[#64748B]">Gestione Personale</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 flex flex-col gap-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavItem key={item.path} item={item} />
          ))}
        </nav>

        {/* User & Logout */}
        <div className="p-4 border-t border-[#FFD700]/15">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-[#FFD700]/20 flex items-center justify-center">
              <span className="text-[#FFD700] font-bold">A</span>
            </div>
            <div>
              <p className="text-sm font-medium text-white">Arasay</p>
              <p className="text-xs text-[#64748B]">Account attivo</p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={onLogout}
            className="w-full justify-start gap-3 text-red-400 hover:text-red-300 hover:bg-red-500/10"
            data-testid="logout-btn-desktop"
          >
            <LogOut size={20} />
            Esci
          </Button>
        </div>
      </aside>

      {/* Mobile spacer */}
      <div className="lg:hidden h-16" />
    </>
  );
}
