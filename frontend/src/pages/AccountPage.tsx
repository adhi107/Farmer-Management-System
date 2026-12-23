import { LogOut, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';

export function AccountPage() {
  const { lang, t, user, logout, showNotification } = useAppStore();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    showNotification(lang === 'te' ? 'లాగ్ అవుట్ అయ్యారు.' : 'Signed out.');
    navigate('/login', { replace: true });
  }

  return (
    <section aria-labelledby="account-heading" className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">
      <h1 id="account-heading" className="text-2xl text-rythu-950">{lang === 'te' ? 'నా ఖాతా' : 'My account'}</h1>
      <div className="mt-5 flex items-center gap-3 rounded-xl bg-rythu-50 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-rythu-100 text-rythu-800">
          <UserRound size={21} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-600">{t.auth.loggedInAs}</p>
          <p className="break-words font-bold text-rythu-950">{user.fullName || user.phone}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-rythu-200 px-4 font-semibold text-rythu-800 hover:bg-rythu-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rythu-600"
      >
        <LogOut size={18} aria-hidden="true" />
        {t.auth.logout}
      </button>
    </section>
  );
}
