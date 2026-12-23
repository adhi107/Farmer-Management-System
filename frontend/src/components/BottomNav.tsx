import { Mic } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { destinationLabel, destinations, getWorkspace, type Destination } from '../workspace';
import { workspaceIcons } from './workspaceIcons';

export function BottomNav() {
  const { lang, setVoiceOpen, user } = useAppStore();
  const workspace = getWorkspace(user);
  const hasVoice = workspace.tools.includes('voice');
  const linkClass = 'grid min-h-12 min-w-0 content-center justify-items-center gap-0.5 rounded-xl px-0.5 text-[10px] font-semibold leading-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rythu-600';

  function renderLink(destination: Destination) {
    const Icon = workspaceIcons[destination];
    return (
      <NavLink
        key={destination}
        to={destinations[destination].path}
        end
        className={({ isActive }) => `${linkClass} ${isActive ? 'bg-rythu-100 text-rythu-900' : 'text-slate-600 hover:bg-slate-100'}`}
      >
        <Icon size={19} aria-hidden="true" />
        <span className="max-w-full truncate">{destinationLabel(destination, workspace, lang)}</span>
      </NavLink>
    );
  }

  return (
    <nav aria-label={lang === 'te' ? 'ప్రధాన మెనూ' : 'Main navigation'} className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-[#fffefa] px-2 pt-1 pb-[max(0.3rem,env(safe-area-inset-bottom))] shadow-card md:hidden">
      <div className="mx-auto grid max-w-lg auto-cols-fr grid-flow-col items-center gap-0.5">
        {hasVoice ? (
          <>
            {workspace.mobile.slice(0, 2).map(renderLink)}
            <button
              type="button"
              onClick={() => setVoiceOpen(true)}
              aria-label={lang === 'te' ? 'వాయిస్ అసిస్టెంట్' : 'Voice Assistant'}
              className="grid size-12 place-items-center justify-self-center rounded-full bg-rythu-700 text-white shadow-md active:bg-rythu-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rythu-600"
            >
              <Mic size={20} aria-hidden="true" />
            </button>
            {workspace.mobile.slice(2).map(renderLink)}
          </>
        ) : workspace.mobile.map(renderLink)}
      </div>
    </nav>
  );
}
