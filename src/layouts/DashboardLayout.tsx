import { useRef } from 'react';
import { Outlet } from 'react-router-dom';

import { AuthenticatedHeaderControls } from '../components/AuthenticatedHeaderControls';
import Footer from '../components/Footer';
import Header from '../components/Header';
import StickyButton from '../components/StickyButton';
import { LEGAL_ROUTES } from '../constants';
import { useAuth } from '../hooks/useAuth';

/**
 * Provides guild navigation and renders the active dashboard route outlet.
 *
 * Changing the guild selector updates the route without managing dashboard
 * data locally. The logout link delegates session termination to the Botbito API.
 * @returns The authenticated dashboard shell and active route content.
 */
export const DashboardLayout = () => {
  const { user, guilds } = useAuth();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex h-screen overflow-hidden text-slate-100">
      <div className="flex h-full w-full flex-col overflow-hidden">
        <Header
          logoText="Botbito"
          routes={LEGAL_ROUTES}
          rightContent={<AuthenticatedHeaderControls user={user} guilds={guilds} />}
        />

        <div
          ref={scrollContainerRef}
          className="relative h-full w-full flex-1 overflow-auto px-3 pt-4 md:px-8"
        >
          <div className="overflow-hidden rounded-lg">
            <main className="bg-gray-950/60 p-3 md:p-5">
              <Outlet />
            </main>
            <Footer />
          </div>
          <StickyButton scrollContainerRef={scrollContainerRef} trackRootOnly />
        </div>
      </div>
    </div>
  );
};
