import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Globe2, LockKeyhole, Sprout, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/useAppStore';
import { destinations, getWorkspace } from '../workspace';
import './LoginPage.css';

const farmPhoto = new URL('../assets/paddy-field-login.webp', import.meta.url).href;

const loginCopy = {
  en: {
    heading: 'Welcome back',
    intro: 'Sign in to your RythuConnect account.',
    username: 'Username',
    usernameHint: 'Username or mobile',
    passwordHint: 'Enter your password',
    show: 'Show password',
    hide: 'Hide password',
    market: 'Back to marketplace',
    heroFirst: 'From our fields',
    heroSecond: 'to your table.',
    heroDescription: 'Connecting farmers and buyers across Andhra Pradesh.',
    invalid: 'Check your username and password and try again.',
    suspended: 'This account is suspended. Contact your administrator.',
    unavailable: 'We couldn’t sign you in right now. Please try again.',
    signedIn: 'Signed in successfully.'
  },
  te: {
    heading: 'తిరిగి స్వాగతం',
    intro: 'మీ రైతు కనెక్ట్ ఖాతాలోకి ప్రవేశించండి.',
    username: 'వినియోగదారు పేరు',
    usernameHint: 'పేరు లేదా మొబైల్ నంబర్',
    passwordHint: 'మీ పాస్‌వర్డ్ నమోదు చేయండి',
    show: 'పాస్‌వర్డ్ చూపించండి',
    hide: 'పాస్‌వర్డ్ దాచండి',
    market: 'మార్కెట్‌కు తిరిగి వెళ్లండి',
    heroFirst: 'మా పొలాల నుంచి',
    heroSecond: 'మీ ఇంటికి.',
    heroDescription: 'ఆంధ్రప్రదేశ్‌లోని రైతులను, కొనుగోలుదారులను కలుపుతున్నాం.',
    invalid: 'వినియోగదారు పేరు, పాస్‌వర్డ్ సరిచూసి మళ్లీ ప్రయత్నించండి.',
    suspended: 'ఈ ఖాతా నిలిపివేయబడింది. మీ నిర్వాహకుడిని సంప్రదించండి.',
    unavailable: 'ప్రస్తుతం లాగిన్ కావడం సాధ్యం కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.',
    signedIn: 'విజయవంతంగా లాగిన్ అయ్యారు.'
  }
};

export function LoginPage() {
  const { lang, setLanguage, t, loginUser, showNotification } = useAppStore();
  const navigate = useNavigate();
  const copy = loginCopy[lang];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<'invalid' | 'suspended' | 'unavailable' | null>(null);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const identifier = username.trim();
    if (!identifier) {
      setError('invalid');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const { data } = await apiClient.post('/auth/login', { username: identifier, password });
      localStorage.setItem('rc_token', data.access_token);
      loginUser({
        userId: data.user_id,
        phone: data.phone,
        role: data.role,
        fullName: data.full_name,
        tenantId: data.tenant_id,
        district: data.district ?? '',
        demoAccount: data.demo_account === true,
        token: data.access_token
      });
      showNotification(copy.signedIn);
      navigate(destinations[getWorkspace({ role: data.role, isAuthenticated: true }).home].path, { replace: true });
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      setError(status === 401 ? 'invalid' : status === 403 ? 'suspended' : 'unavailable');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="farm-login">
      <header className="farm-login__header">
        <Link to="/" className="farm-login__brand">
          <span className="farm-login__logo"><Sprout size={24} aria-hidden="true" /></span>
          <span>{t.appName}</span>
        </Link>
        <button
          type="button"
          className="farm-login__language"
          onClick={() => setLanguage(lang === 'te' ? 'en' : 'te')}
        >
          <Globe2 size={17} aria-hidden="true" />
          <span lang={lang === 'te' ? 'en' : 'te'}>{lang === 'te' ? 'English' : 'తెలుగు'}</span>
        </button>
      </header>

      <main className="farm-login__card">
        <div className="farm-login__hero">
          <img src={farmPhoto} alt="" />
          <div className="farm-login__story">
            <p className="farm-login__headline">
              {copy.heroFirst}<br /><em>{copy.heroSecond}</em>
            </p>
            <p className="farm-login__description">{copy.heroDescription}</p>
          </div>
        </div>

        <section className="farm-login__panel" aria-labelledby="login-heading">
          <div className="farm-login__content">
            <h1 id="login-heading">{copy.heading}</h1>
            <p className="farm-login__intro">{copy.intro}</p>

            <form className="farm-login__form" onSubmit={handleLogin}>
              <div className="farm-login__field">
                <label htmlFor="login-username">{copy.username}</label>
                <div className="farm-login__input">
                  <UserRound size={19} aria-hidden="true" />
                  <input
                    id="login-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder={copy.usernameHint}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="farm-login__field">
                <label htmlFor="login-password">{t.auth.passwordLabel}</label>
                <div className="farm-login__input">
                  <LockKeyhole size={19} aria-hidden="true" />
                  <input
                    id="login-password"
                    name="password"
                    type={passwordVisible ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder={copy.passwordHint}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="farm-login__visibility"
                    aria-label={passwordVisible ? copy.hide : copy.show}
                    onClick={() => setPasswordVisible(!passwordVisible)}
                  >
                    {passwordVisible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {error && <p className="farm-login__error" role="alert">{copy[error]}</p>}

              <button type="submit" className="farm-login__submit" disabled={isSubmitting}>
                {isSubmitting ? t.common.loading : t.auth.signInButton}
                {!isSubmitting && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>

            <div className="farm-login__links">
              <Link to="/"><ArrowLeft size={17} aria-hidden="true" />{copy.market}</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
