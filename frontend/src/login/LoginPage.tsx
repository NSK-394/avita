import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AvitaLogo,
  BrandPanel,
  LoginForm,
  SecurityFooter,
  SessionContextStrip,
  SimulatedEnvironmentBanner,
  TrustLattice,
} from './components';
import { api, type SethuMode } from '../api';
import { LOGIN_BG_LQIP } from './lqip';
import { ROLE_MAP, type Role } from './roles';
import {
  LOCALES,
  getSyncDefaultLocale,
  loadLocale,
  tKey,
  type LocaleCode,
  type TranslationDict,
} from '../i18n';
import { useAppState } from '../appState';
import { DEMO_ACCOUNTS, homePath } from '../session';
import './login.css';

const VERIFY_MOMENT_MS = 600;

export default function LoginPage() {
  const navigate = useNavigate();
  const { session, signIn } = useAppState();

  const [role, setRole] = useState<Role>('school');
  const [locale, setLocale] = useState<LocaleCode>('en');
  const [dict, setDict] = useState<TranslationDict>(() => getSyncDefaultLocale());
  const [sethuMode, setSethuMode] = useState<SethuMode | null>(null);

  const [verifyingMoment, setVerifyingMoment] = useState(false);
  const [bgLoaded, setBgLoaded] = useState(false);
  const bgImgRef = useRef<HTMLImageElement>(null);

  if (session) {
    return <Navigate to={homePath(session)} replace />;
  }

  useEffect(() => {
    document.documentElement.lang = LOCALES[locale].bcp47;
  }, [locale]);

  useEffect(() => {
    let active = true;
    api
      .getHealth()
      .then((res) => {
        if (active) setSethuMode(res.sethu_mode);
      })
      .catch(() => {
        if (active) setSethuMode(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLocaleChange = useCallback((nextLocale: LocaleCode) => {
    setLocale(nextLocale);
    loadLocale(nextLocale).then((loaded) => {
      setDict(loaded);
    });
  }, []);

  useEffect(() => {
    if (bgImgRef.current?.complete && bgImgRef.current.naturalWidth > 0) {
      setBgLoaded(true);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (e.key === '1') setRole('police');
      else if (e.key === '2') setRole('wallet');
      else if (e.key === '3') setRole('school');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleContinue = useCallback(
    (selectedRole: Role) => {
      const sessionRole = selectedRole === 'wallet' ? 'worker' : selectedRole;
      const account = DEMO_ACCOUNTS.find((candidate) => candidate.role === sessionRole);
      if (!account) return;
      signIn(account);

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) {
        navigate(homePath(account));
        return;
      }

      setVerifyingMoment(true);
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.removeEventListener('keydown', finish);
        window.clearTimeout(timerId);
        navigate(homePath(account));
      };
      window.addEventListener('keydown', finish, { once: true });
      const timerId = window.setTimeout(finish, VERIFY_MOMENT_MS);
    },
    [navigate, signIn]
  );

  return (
    <div className="av" lang={LOCALES[locale].bcp47}>
      <SimulatedEnvironmentBanner
        locale={locale}
        onLocaleChange={handleLocaleChange}
        dict={dict}
        sethuMode={sethuMode}
      />

      <main className="av-stage">
        <div className="av-stage-media">
          {!bgLoaded && (
            <img
              src={LOGIN_BG_LQIP}
              alt=""
              aria-hidden="true"
              className="av-stage-lqip"
            />
          )}
          <picture>
            <source
              type="image/avif"
              srcSet="/images/avita-login-828.avif 828w, /images/avita-login-1600.avif 1600w"
              sizes="100vw"
            />
            <source
              type="image/webp"
              srcSet="/images/avita-login-828.webp 828w, /images/avita-login-1600.webp 1600w"
              sizes="100vw"
            />
            <img
              ref={bgImgRef}
              src="/images/avita-login-1600.png"
              srcSet="/images/avita-login-828.png 828w, /images/avita-login-1600.png 1600w"
              sizes="100vw"
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              onLoad={() => setBgLoaded(true)}
              className="av-stage-img"
            />
          </picture>
        </div>

        <div className="av-stage-scrims" aria-hidden="true" />
        <div className="av-stage-ambient" aria-hidden="true" />

        <TrustLattice
          activeNode={ROLE_MAP[role].latticeNode}
          ariaLabel={tKey(dict, 'lattice.ariaLabel')}
          labels={{
            issuer: tKey(dict, 'lattice.issuer'),
            holder: tKey(dict, 'lattice.holder'),
            verifier: tKey(dict, 'lattice.verifier'),
          }}
        />

        <div className="av-main">
          <BrandPanel
            selectedRole={role}
            verifying={verifyingMoment}
            dict={dict}
          />

          <section className="av-workspace" aria-label={tKey(dict, 'form.heading')}>
            <div className="av-mobile-head">
              <AvitaLogo size={24} verifyAnim={verifyingMoment} />
              <span className="av-mobile-word">{tKey(dict, 'brand.wordmark')}</span>
            </div>

            <LoginForm
              role={role}
              onRoleChange={setRole}
              onContinue={handleContinue}
              verifyingMoment={verifyingMoment}
              dict={dict}
            />

            <SessionContextStrip dict={dict} />
          </section>
        </div>
      </main>

      <SecurityFooter dict={dict} sethuMode={sethuMode} />
    </div>
  );
}
