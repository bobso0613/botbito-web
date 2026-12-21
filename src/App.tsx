import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import { DashboardLayout } from './layouts/DashboardLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';

/**
 * Normalizes a Vite base URL for React Router.
 * @param baseUrl The configured Vite base URL.
 * @returns The base path without a trailing slash, or root for an empty value.
 */
export const deriveAppBasename = (baseUrl: string): string => baseUrl.replace(/\/$/, '') || '/';

const APP_BASENAME = deriveAppBasename(import.meta.env.BASE_URL);

/**
 * Selects login, loading, error, or authenticated routing based on auth state.
 * @returns The view for the current authentication lifecycle state.
 */
const ProtectedApp = () => {
  const { status, error } = useAuth();

  if (status === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 text-slate-300">
        Loading your Botbito guilds…
      </main>
    );
  }

  if (status === 'anonymous') return <LoginPage />;
  if (status === 'error') {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 px-6 text-center text-red-200">
        <section className="max-w-lg rounded-2xl border border-red-900 bg-red-950/40 p-6">
          <h1 className="text-xl font-semibold">Botbito API unavailable</h1>
          <p className="mt-3 text-red-300">{error}</p>
        </section>
      </main>
    );
  }

  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<Navigate to="/guilds" replace />} />
        <Route path="/guilds/:guildId" element={<DashboardPage />} />
        <Route path="/guilds" element={<DashboardPage requiresGuildSelection />} />
        <Route path="*" element={<Navigate to="/guilds" replace />} />
      </Route>
    </Routes>
  );
};

/**
 * Provides client-side routing and initializes the authenticated application.
 * @returns The top-level Botbito web application.
 */
const App = () => (
  <BrowserRouter basename={APP_BASENAME}>
    <AuthProvider>
      <ProtectedApp />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
