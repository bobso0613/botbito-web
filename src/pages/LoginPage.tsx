import { loginUrl } from '../services/api';

/**
 * Presents the Discord OAuth entry point for unauthenticated visitors.
 *
 * Authentication occurs at the Botbito API endpoint; this page does not collect
 * Discord credentials and the client never handles an OAuth token directly.
 * @returns The full-page login call to action.
 */
export const LoginPage = () => (
  <main className="grid min-h-screen place-items-center bg-slate-950 px-6">
    <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl shadow-indigo-950/30">
      <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-500 text-2xl font-black text-white">
        B
      </div>
      <h1 className="text-3xl font-bold text-white">Botbito Dashboard</h1>
      <p className="mt-3 text-slate-400">
        Sign in with Discord to view payouts, signups, exports, and guild settings for servers that
        use Botbito.
      </p>
      <a
        href={loginUrl}
        className="mt-8 inline-flex w-full justify-center rounded-xl bg-indigo-500 px-5 py-3 font-semibold text-white transition hover:bg-indigo-400"
      >
        Continue with Discord
      </a>
      <p className="mt-4 text-xs text-slate-500">
        Your Botbito password is never collected. Discord authentication happens through the
        official OAuth flow.
      </p>
    </section>
  </main>
);
