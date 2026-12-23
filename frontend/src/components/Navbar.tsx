import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { Menu, Mic, ShoppingBag, Globe, Sprout, User, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { destinations, getWorkspace } from '../workspace';

export const Navbar: React.FC<{ onOpenCart: () => void }> = ({ onOpenCart }) => {
  const { lang, setLanguage, t, user, cart, isSidebarOpen, setVoiceOpen, toggleSidebar } = useAppStore();

  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const workspace = getWorkspace(user);

  return (
    <header className="sticky top-0 z-40 bg-slate-950 text-white shadow-sm border-b border-slate-800/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2">
        {/* Left Side: Sidebar Toggle Menu + Brand Logo */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          {/* Sidebar Toggle Button */}
          <button
            onClick={toggleSidebar}
            aria-label="Toggle Navigation Sidebar"
            aria-expanded={isSidebarOpen}
            aria-controls="workspace-sidebar"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-800 transition active:scale-95"
          >
            <Menu className="w-4 h-4 text-slate-200" />
            <span className="hidden sm:inline tracking-tight text-slate-200">
              {lang === 'te' ? 'మెనూ' : 'Menu'}
            </span>
          </button>

          {/* Brand Logo & Tagline */}
          <Link to={destinations[workspace.home].path} className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <div className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 rounded-lg sm:rounded-xl bg-rythu-950 border border-rythu-800/80 flex items-center justify-center text-[#f2dfac] shadow-xs">
              <Sprout className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="truncate font-bold text-sm sm:text-base tracking-tight text-white">{t.appName}</span>
                <span className="hidden lg:inline text-[10px] font-semibold px-2 py-0.5 rounded-md uppercase text-rythu-200 bg-rythu-900/60 border border-rythu-700/60">
                  {workspace.title[lang]}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden md:block">{t.tagline}</p>
            </div>
          </Link>
        </div>

        {/* Right Action Controls (Farm Theme) */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          {workspace.links.includes('addCrop') && (
            <Link
              to={destinations.addCrop.path}
              className="hidden sm:flex items-center space-x-1.5 bg-rythu-600 hover:bg-rythu-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5 text-white" />
              <span>{lang === 'te' ? 'పంట నమోదు' : '+ Add Produce'}</span>
            </Link>
          )}

          {workspace.tools.includes('voice') && <button
            onClick={() => setVoiceOpen(true)}
            aria-label="Voice Assistant"
            className="hidden sm:flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white px-3 py-1.5 rounded-xl text-xs font-medium transition active:scale-95"
          >
            <Mic className="w-3.5 h-3.5 text-rythu-400" />
            <span className="hidden xs:inline">{lang === 'te' ? 'వాయిస్' : 'Voice'}</span>
          </button>}

          {/* Language Switcher */}
          <button
            onClick={() => setLanguage(lang === 'te' ? 'en' : 'te')}
            className="hidden sm:flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl text-xs font-semibold transition text-slate-200 hover:text-white"
          >
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span>{lang === 'te' ? 'English' : 'తెలుగు'}</span>
          </button>

          {/* Account Profile / Login */}
          <Link
            to={user.isAuthenticated ? '/account' : '/login'}
            className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl text-xs font-semibold transition text-slate-200 hover:text-white"
            aria-label={lang === 'te' ? 'ఖాతా' : 'Account'}
          >
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span className="max-w-[70px] sm:max-w-[100px] truncate hidden sm:inline">
              {user.fullName || (lang === 'te' ? 'లాగిన్' : 'Sign in')}
            </span>
          </Link>

          {workspace.tools.includes('checkout') && <button
            onClick={onOpenCart}
            className="relative grid min-h-11 min-w-11 place-items-center rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white transition active:scale-95"
            aria-label="View Cart"
          >
            <ShoppingBag className="w-4 h-4 text-slate-200" />
            {totalCartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-rythu-600 text-white font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {totalCartCount}
              </span>
            )}
          </button>}
        </div>
      </div>
    </header>
  );
};
