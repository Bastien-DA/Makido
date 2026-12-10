import logo from '@brand/logos/logo-principal-makido.png';
import { Link } from 'react-router';

import { paths } from '@/shared/paths';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';

export function Hero() {
  return (
    <section>
      <div className="grid grid-cols-[1fr_1.1fr] items-center gap-2">
        <div className="relative z-10">
          <img alt="Makido" className="w-[28cqw] max-w-52" src={logo} />
          {/* The only brush lettering of the kiosk, like the one of the logo */}
          <h1 className="mt-6 origin-left -rotate-4 font-brush text-[clamp(2rem,8cqw,3.875rem)] leading-[1.15] whitespace-nowrap">
            Composez
            <br />
            votre burger
            <br />
            asiatique
          </h1>
        </div>

        <Picture
          alt="Burger signature Makido"
          className="-mr-3 aspect-square"
          icon="burger"
          src="/images/home/hero-burger.png"
        />
      </div>

      <Link
        className={`${buttonStyles.primary} mt-4 flex! min-h-20! text-2xl!`}
        to={paths.categories}
      >
        Commencer ma commande
        <Icon name="arrow-right" />
      </Link>
    </section>
  );
}
