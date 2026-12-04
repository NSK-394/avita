import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppStateProvider, useAppState } from './appState';
import { ConsoleShell } from './console/ConsoleShell';
import LoginPage from './login/LoginPage';
import { LOGIN_PATH, homePath } from './session';

const BrandPage = lazy(() => import('./brand/BrandPage'));

/** The first screen is the login; a visitor who is already logged in goes to their own screen. */
function RootRedirect() {
  const { session } = useAppState();
  return <Navigate to={session ? homePath(session) : LOGIN_PATH} replace />;
}

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path={LOGIN_PATH} element={<LoginPage />} />
          <Route
            path="/brand"
            element={
              <Suspense fallback={null}>
                <BrandPage />
              </Suspense>
            }
          />
          <Route path="/:role/:page?" element={<ConsoleShell />} />
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  );
}
