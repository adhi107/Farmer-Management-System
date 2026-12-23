import { lazy, Suspense, useState } from 'react';
import { Camera, Globe, MapPin, Mic, PlusCircle, Sparkles, Sprout, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { destinationLabel, destinations, getWorkspace } from '../workspace';
import { AICropScannerModal } from './AICropScannerModal';
import { AddCustomCropModal } from './AddCustomCropModal';
import { workspaceIcons } from './workspaceIcons';

const AIForecastModal = lazy(() =>
  import('./AIForecastModal').then(({ AIForecastModal }) => ({ default: AIForecastModal }))
);

export function Sidebar() {
  const { lang, t, setLanguage, user, isSidebarOpen, setSidebarOpen, setVoiceOpen } = useAppStore();
  const workspace = getWorkspace(user);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isForecastOpen, setIsForecastOpen] = useState<boolean | null>(null);
  const [isAddCropOpen, setIsAddCropOpen] = useState(false);

  function closeOnMobile() {
    if (window.innerWidth < 1024) setSidebarOpen(false);
  }

  const tools = [
    { id: 'scan', icon: Camera, label: lang === 'te' ? 'నాణ్యత స్కానర్' : 'Crop scanner', open: () => setIsScannerOpen(true) },
    { id: 'forecast', icon: Sparkles, label: lang === 'te' ? 'ధరల అంచనా' : 'Price forecast', open: () => setIsForecastOpen(true) },
    { id: 'cropCatalog', icon: PlusCircle, label: lang === 'te' ? 'కొత్త పంట నమోదు' : 'Register crop', open: () => setIsAddCropOpen(true) },
    { id: 'voice', icon: Mic, label: t.common.voiceAssist, open: () => setVoiceOpen(true) }
  ] as const;
  const availableTools = tools.filter(({ id }) => workspace.tools.includes(id));

  return (
    <>
      {isSidebarOpen && (
        <button type="button" onClick={() => setSidebarOpen(false)} tabIndex={-1} aria-label={lang === 'te' ? 'మెనూ మూసివేయండి' : 'Close menu'} className="fixed inset-0 z-40 bg-black/60 lg:hidden" />
      )}

      <aside
        id="workspace-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[calc(100vw-2rem)] flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 lg:shadow-none ${isSidebarOpen ? 'translate-x-0' : 'invisible -translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 bg-rythu-950 p-4 text-white">
          <Link to={destinations[workspace.home].path} onClick={closeOnMobile} className="flex items-center gap-2.5 font-bold">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-rythu-800 text-[#f2dfac]">
              <Sprout size={19} aria-hidden="true" />
            </span>
            <span>{t.appName}</span>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} aria-label={lang === 'te' ? 'మెనూ మూసివేయండి' : 'Close sidebar'} className="grid size-11 place-items-center rounded-xl hover:bg-rythu-800">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rythu-900 text-xs font-bold text-white">{workspace.initials}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-rythu-950">{user.fullName || workspace.title[lang]}</p>
            {user.fullName && <p className="text-xs font-semibold text-rythu-800">{workspace.title[lang]}</p>}
            {user.isAuthenticated && user.district && user.role !== 'SUPER_ADMIN' && (
              <p className="flex items-center gap-1 text-xs text-slate-600"><MapPin size={13} aria-hidden="true" />{user.district}</p>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <nav aria-label={lang === 'te' ? 'కార్యస్థల మెనూ' : 'Workspace navigation'} className="space-y-1">
            {workspace.links.map((destination) => {
              const Icon = workspaceIcons[destination];
              return (
                <NavLink
                  key={destination}
                  to={destinations[destination].path}
                  onClick={closeOnMobile}
                  end
                  className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${isActive ? 'bg-rythu-100 text-rythu-950' : 'text-slate-800 hover:bg-slate-100'}`}
                >
                  <Icon size={18} className="shrink-0" aria-hidden="true" />
                  {destinationLabel(destination, workspace, lang)}
                </NavLink>
              );
            })}
          </nav>

          {availableTools.length > 0 && (
            <div className="mt-4 space-y-1 border-t border-slate-200 pt-3">
              {availableTools.map(({ id, icon: Icon, label, open }) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => { open(); closeOnMobile(); }}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <Icon size={18} className="shrink-0 text-rythu-700" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50 p-3">
          <button type="button" onClick={() => setLanguage(lang === 'te' ? 'en' : 'te')} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100">
            <Globe size={16} aria-hidden="true" />
            <span lang={lang === 'te' ? 'en' : 'te'}>{lang === 'te' ? 'English' : 'తెలుగు'}</span>
          </button>
        </div>
      </aside>

      {workspace.tools.includes('scan') && <AICropScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />}
      {workspace.tools.includes('forecast') && isForecastOpen !== null && (
        <Suspense fallback={<div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" role="status"><span className="rounded-xl bg-white p-4 font-semibold text-rythu-900">{t.common.loading}</span></div>}>
          <AIForecastModal isOpen={isForecastOpen} onClose={() => setIsForecastOpen(false)} />
        </Suspense>
      )}
      {workspace.tools.includes('cropCatalog') && <AddCustomCropModal isOpen={isAddCropOpen} onClose={() => setIsAddCropOpen(false)} />}
    </>
  );
}
