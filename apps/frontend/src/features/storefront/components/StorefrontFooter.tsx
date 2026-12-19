import { Link } from 'react-router-dom';

import { LOGIN_ROUTE } from '../../auth/auth.constants';
import { STOREFRONT_BUSINESS as B, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontPage } from '../storefront.types';
import { pageSocials } from '../storefront.utils';
import { SOCIAL_GLYPHS } from './SocialIcons';
import { ScallopEdge } from './ScallopEdge';

const CURRENT_YEAR = new Date().getFullYear();

const LINK_CLASS =
  'rounded underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/** Brand, social accounts and the quiet link to the staff sign-in. */
export function StorefrontFooter({ page }: Readonly<{ page: StorefrontPage }>) {
  const socials = pageSocials(page);

  return (
    <footer className="bg-strawberry pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] text-berry-ink/80">
      <ScallopEdge className="text-blush" />
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 pt-10 sm:px-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-treat text-5xl text-primary">{B.name}</p>
          <p className="mt-2 text-berry-ink/80">{B.slogan}</p>
        </div>

        {socials.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold text-berry-ink">{M.followUs}</p>
            {socials.map((social) => {
              const Glyph = SOCIAL_GLYPHS[social.network];
              return (
                <a
                  key={social.network}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 ${LINK_CLASS}`}
                >
                  <Glyph className="h-5 w-5" />
                  {social.handle}
                </a>
              );
            })}
          </div>
        )}
      </div>

      <div className="mx-auto mt-12 flex max-w-6xl flex-wrap gap-x-6 gap-y-2 border-t border-dashed border-berry-ink/20 px-5 pt-6 text-sm sm:px-8">
        <span>
          © {CURRENT_YEAR} {B.name}
        </span>
        <Link to={LOGIN_ROUTE} className={LINK_CLASS}>
          {M.staffAccess}
        </Link>
      </div>
    </footer>
  );
}
