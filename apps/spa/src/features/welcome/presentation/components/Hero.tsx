import logo from '@brand/logos/logo-principal-makido.png';
import { Link } from 'react-router';

import { paths } from '@/shared/paths';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Waves } from '@/shared/ui/Decor';
import { Icon } from '@/shared/ui/Icon';
import { Picture } from '@/shared/ui/Picture';

export function Hero() {
  return (
    <section className="relative isolate px-5 pt-5 @xl:px-7">
      <Waves floating side="left" className="-bottom-8 -z-10 h-52 w-80" />
      <Waves floating side="right" className="-bottom-12 -z-10 h-64 w-80" />

      <div className="grid grid-cols-[1fr_1.1fr] items-center gap-2">
        <div className="relative z-10">
          <img alt="" className="w-[32cqw] max-w-60" src={logo} />
          <h1 className="mt-4 -rotate-6 font-brush text-[clamp(2rem,8.6cqw,4.1rem)] leading-[1.15] whitespace-nowrap">
            Bienvenue
            <br />
            chez <span className="text-[#ff3038]">Makido !</span>
          </h1>
          <p className="mt-4 -rotate-2 text-center text-[clamp(1rem,3cqw,1.45rem)] leading-snug">
            Composez votre
            <br />
            burger asiatique
          </p>
        </div>

        <div className="relative aspect-[10/11]">
          <Picture
            alt="Burger signature Makido"
            className="absolute! inset-y-0 -right-3 -left-4"
            icon="burger"
            src="/images/home/hero-burger.png"
          />
        </div>
      </div>

      <Link
        className={`${buttonStyles.primary} relative mx-auto mt-2 flex! min-h-16 w-full max-w-[26rem] text-xl!`}
        to={paths.categories}
      >
        Commencer ma commande
        <Icon name="arrow-right" className="size-7" />
      </Link>
    </section>
  );
}
