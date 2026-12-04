import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConsoleShell } from './console/ConsoleShell';

const BrandPage = lazy(() => import('./brand/BrandPage'));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/police/dashboard" replace />} />
        <Route
          path="/brand"
          element={
            <Suspense fallback={null}>
              <BrandPage />
            </Suspense>
          }
        />
        <Route path="/:role/:page?" element={<ConsoleShell />} />
        <Route path="*" element={<Navigate to="/police/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
