import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Building2, LogIn, Shield, User } from 'lucide-react';
import { useAppState } from '../appState';
import {
  DEMO_ACCOUNTS,
  DEMO_PASSWORD,
  findAccountByUsername,
  homePath,
  type DemoAccount,
} from '../session';
import '../console/console.css';

const ACCOUNT_ICON = { police: Shield, worker: User, school: Building2 } as const;

export default function LoginPage() {
  const { session, signIn } = useAppState();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (session) return <Navigate to={homePath(session)} replace />;

  const selected = findAccountByUsername(username);

  const pick = (account: DemoAccount) => {
    setUsername(account.username);
    setPassword(DEMO_PASSWORD);
    setError('');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const account = findAccountByUsername(username);
    if (!account) {
      setError('No such demo account. Pick one from the list below.');
      return;
    }
    signIn(account);
    navigate(homePath(account), { replace: true });
  };

  return (
    <div className="console">
      <div className="k-notice-strip">SIMULATED police unit, synthetic data</div>

      <main className="k-login-main">
        <div className="k-login-card">
          <div className="k-login-brand">
            <span className="k-wordmark">AVITA</span>
            <span className="k-login-tag">Digital child-safety clearance</span>
          </div>

          <div className="k-login-body">
            <h1 id="k-login-title">Log in</h1>
            <p className="k-login-lead">
              Demo only: there is no real authentication. Pick a demo account below, then log in.
            </p>

            <form onSubmit={submit} aria-labelledby="k-login-title" noValidate>
              <div className="k-field">
                <label htmlFor="k-login-username">Username</label>
                <input
                  id="k-login-username"
                  className="k-select font-mono"
                  value={username}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Choose a demo account"
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError('');
                  }}
                  data-login-username
                />
              </div>
              <div className="k-field">
                <label htmlFor="k-login-password">Password</label>
                <input
                  id="k-login-password"
                  type="password"
                  className="k-select"
                  value={password}
                  autoComplete="off"
                  placeholder="Filled in for you"
                  onChange={(e) => setPassword(e.target.value)}
                  data-login-password
                />
              </div>

              {error && (
                <div className="k-status-bar k-bar-alert" role="alert" data-login-error>
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="k-btn-yellow k-btn-full"
                disabled={!selected || !password}
                data-login-submit
              >
                <LogIn size={16} aria-hidden="true" />
                <span>Log in</span>
              </button>
            </form>

            <section className="k-account-section" aria-label="Demo accounts">
              <h2 className="k-section-title">Demo accounts</h2>
              <p className="k-login-lead">
                Click one to fill the form. The password for every account is{' '}
                <code className="font-mono">{DEMO_PASSWORD}</code>.
              </p>
              <ul className="k-account-list">
                {DEMO_ACCOUNTS.map((a) => {
                  const Icon = ACCOUNT_ICON[a.role];
                  const isSelected = selected?.id === a.id;
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        className={isSelected ? 'k-account is-selected' : 'k-account'}
                        aria-pressed={isSelected}
                        onClick={() => pick(a)}
                        data-demo-account={a.id}
                      >
                        <Icon size={18} aria-hidden="true" />
                        <span className="k-account-copy">
                          <strong>{a.title}</strong>
                          <small>{a.subtitle}</small>
                        </span>
                        <span className="k-account-cred font-mono">
                          {a.username} / {DEMO_PASSWORD}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
