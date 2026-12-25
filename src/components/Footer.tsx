import { getDiscordUserDeepLink, getDiscordUserUrl, openDiscordLink } from '../utils/discord-links';

const creatorId = '92073343238279168';
const creatorUrl = getDiscordUserUrl(creatorId);
const creatorDeepLink = getDiscordUserDeepLink(creatorId);

/**
 * Site-wide footer displayed at the bottom of every page.
 *
 * Contains a Botbito data disclaimer and developer attribution. Layout is responsive: stacks
 * vertically on small screens and becomes a two-column row on `sm` and above.
 * @returns The site-wide footer.
 */
const Footer = () => {
  return (
    <footer className="w-full border-t border-gray-950/60 px-4 py-2 text-slate-300/70">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-2 text-left text-sm">
          <span>Botbito data is sourced from Discord and the configured payout sheet.</span>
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
        </div>
        <div className="text-right text-sm">
          Made by:{' '}
          <a
            href={creatorUrl}
            data-discord-app-url={creatorDeepLink}
            onClick={(event) => openDiscordLink(event, creatorDeepLink)}
            className="text-sky-300/70 underline decoration-sky-400/60 underline-offset-4 hover:text-sky-200"
          >
            bobito
          </a>{' '}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
