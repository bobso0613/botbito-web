import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import PageLoading from './components/PageLoading';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LegalLayout } from './layouts/LegalLayout';
import { BotbitoDiscordLegalPage } from './pages/BotbitoDiscordLegalPage';
import { CommandsPage } from './pages/CommandsPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { deriveAppBasename } from './utils/app-basename';
import { getSelectedGuildId } from './utils/selected-guild';

const APP_BASENAME = deriveAppBasename(import.meta.env.BASE_URL);
const StarfieldWarpBackground = lazy(() => import('./components/StarfieldWarpBackground'));

const HomeRedirect = () => {
  const { guilds } = useAuth();
  const selectedGuildId = getSelectedGuildId();
  const hasSelectedGuild = guilds.some((guild) => guild.id === selectedGuildId);
  return (
    <Navigate
      to={hasSelectedGuild ? `/guilds/${encodeURIComponent(selectedGuildId)}` : '/guilds'}
      replace
    />
  );
};

/**
 * Selects login, loading, error, or authenticated routing based on auth state.
 * @returns The view for the current authentication lifecycle state.
 */
const AuthenticatedApp = () => {
  const { status, error } = useAuth();

  if (status === 'loading') {
    return <PageLoading message="Loading your Botbito guilds…" />;
  }

  if (status === 'anonymous') return <LoginPage />;
  if (status === 'error') {
    return (
      <main className="grid min-h-screen place-items-center px-6 text-center text-red-200">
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
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/guilds/:guildId" element={<DashboardPage />} />
        <Route path="/guilds" element={<DashboardPage requiresGuildSelection />} />
        <Route path="*" element={<Navigate to="/guilds" replace />} />
      </Route>
    </Routes>
  );
};

const ProtectedApp = () => (
  <Routes>
    <Route element={<LegalLayout />}>
      <Route path="/commands" element={<CommandsPage />} />
      <Route
        path="/botbito-discord/terms-of-service"
        element={<BotbitoDiscordLegalPage title="Terms of Service" />}
      />
      <Route
        path="/botbito-discord/privacy-policy"
        element={<BotbitoDiscordLegalPage title="Privacy Policy" />}
      />
    </Route>
    <Route path="*" element={<AuthenticatedApp />} />
  </Routes>
);

/**
 * Provides client-side routing and initializes the authenticated application.
 * @returns The top-level Botbito web application.
 */
const App = () => (
  <>
    <Suspense fallback={null}>
      <StarfieldWarpBackground />
    </Suspense>
    <div className="relative z-10 min-h-screen">
      <BrowserRouter basename={APP_BASENAME}>
        <AuthProvider>
          <ProtectedApp />
        </AuthProvider>
      </BrowserRouter>
    </div>
  </>
);

export default App;
