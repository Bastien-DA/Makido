import { NavLink, Outlet } from 'react-router';

import { paths } from '@/shared/paths';

export function SiteLayout() {
  return (
    <div className="site">
      <header>
        <nav
          aria-label="Navigation principale"
          className="flex flex-wrap gap-6"
        >
          <NavLink to="/" end>
            Accueil
          </NavLink>
          <NavLink to={paths.home}>Borne</NavLink>
          <NavLink to={paths.kitchen}>Cuisine</NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
