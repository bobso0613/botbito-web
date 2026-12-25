import Header from '../components/Header';
import { LEGAL_ROUTES, PUBLIC_LEGAL_ROUTES } from '../constants';
import { loginUrl } from '../services/api';
import { getDiscordUserDeepLink, getDiscordUserUrl, openDiscordLink } from '../utils/discord-links';

const creatorId = '92073343238279168';
const creatorUrl = getDiscordUserUrl(creatorId);
const creatorDeepLink = getDiscordUserDeepLink(creatorId);

/**
 * Presents the Discord OAuth entry point for unauthenticated visitors.
 *
 * Authentication occurs at the Botbito API endpoint; this page does not collect
 * Discord credentials and the client never handles an OAuth token directly.
 * @returns The full-page login call to action.
 */
export const LoginPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header routes={[...LEGAL_ROUTES, ...PUBLIC_LEGAL_ROUTES]} logoText="Botbito" />
    <main className="grid flex-1 place-items-center px-6 py-8">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl shadow-indigo-950/30">
        <img
          src={`${import.meta.env.BASE_URL}botbitoicon.png`}
          alt=""
          loading="lazy"
          className="mx-auto mb-5 h-[200px] w-[200px] rounded-2xl object-cover"
        />
        <h1 className="text-3xl font-bold text-white">Botbito Dashboard</h1>
        <p className="mt-3 text-slate-400">
          Sign in with Discord to view payouts, signups, exports, and guild settings for servers
          that use Botbito.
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
        <nav
          aria-label="Legal documents"
          className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs"
        >
          <a
            href={`${import.meta.env.BASE_URL}botbito-discord/terms-of-service`}
            className="text-sky-300/70 underline decoration-sky-400/60 underline-offset-4 hover:text-sky-200"
          >
            Terms of Service
          </a>
          <a
            href={`${import.meta.env.BASE_URL}botbito-discord/privacy-policy`}
            className="text-sky-300/70 underline decoration-sky-400/60 underline-offset-4 hover:text-sky-200"
          >
            Privacy Policy
          </a>
        </nav>
        <p className="mt-3 text-xs text-slate-500">
          Made by:{' '}
          <a
            href={creatorUrl}
            data-discord-app-url={creatorDeepLink}
            onClick={(event) => openDiscordLink(event, creatorDeepLink)}
            className="text-sky-300/70 underline decoration-sky-400/60 underline-offset-4 hover:text-sky-200"
          >
            bobito
          </a>
        </p>
      </section>
    </main>
  </div>
);
