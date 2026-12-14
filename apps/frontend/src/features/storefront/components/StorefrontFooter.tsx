import { Link } from 'react-router-dom';

import { LOGIN_ROUTE } from '../../auth/auth.constants';
import { PRIVACY_ROUTE } from '../../privacy/privacy.constants';
import { STOREFRONT_BUSINESS as B, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { InstagramGlyph, TikTokGlyph } from './SocialIcons';

const CURRENT_YEAR = new Date().getFullYear();

const LINK_CLASS =
  'rounded underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-container';

/** Brand, social accounts and the quiet links (privacy, staff sign-in). */
export function StorefrontFooter() {
  return (
    <footer className="bg-berry-ink pb-28 pt-14 text-white/75 md:pb-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 sm:px-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-treat text-4xl text-secondary-container">{B.name}</p>
          <p className="mt-2 text-white/80">{B.slogan}</p>
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-bold text-white">{M.followUs}</p>
          <a
            href={B.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 ${LINK_CLASS}`}
          >
            <InstagramGlyph className="h-5 w-5" />
            {B.instagramHandle}
          </a>
          <a
            href={B.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 ${LINK_CLASS}`}
          >
            <TikTokGlyph className="h-5 w-5" />
            {B.tiktokHandle}
          </a>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-6xl flex-wrap gap-x-6 gap-y-2 border-t border-white/10 px-5 pt-6 text-sm sm:px-8">
        <span>
          © {CURRENT_YEAR} {B.name}
        </span>
        <Link to={PRIVACY_ROUTE} className={LINK_CLASS}>
          {M.privacy}
        </Link>
        <Link to={LOGIN_ROUTE} className={LINK_CLASS}>
          {M.staffAccess}
        </Link>
      </div>
    </footer>
  );
}
