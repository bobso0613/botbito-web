import { useRef } from 'react';
import { Outlet } from 'react-router-dom';

import { AuthenticatedHeaderControls } from '../components/AuthenticatedHeaderControls';
import Footer from '../components/Footer';
import Header from '../components/Header';
import StickyButton from '../components/StickyButton';
import { LEGAL_ROUTES, PUBLIC_LEGAL_ROUTES } from '../constants';
import { useAuth } from '../hooks/useAuth';

/**
 * Public shell for legal documents.
 *
 * Authentication is optional and never gates access to the documents.
 * @returns Public legal page layout with optional authenticated account controls.
 */
export const LegalLayout = () => {
  const { status, user, guilds } = useAuth();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex h-screen overflow-hidden text-slate-100">
      <div className="flex h-full w-full flex-col overflow-hidden">
        <Header
          routes={
            status === 'authenticated' ? LEGAL_ROUTES : [...LEGAL_ROUTES, ...PUBLIC_LEGAL_ROUTES]
          }
          logoText="Botbito"
          rightContent={
            status === 'authenticated' ? (
              <AuthenticatedHeaderControls user={user} guilds={guilds} />
            ) : undefined
          }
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
