import logo from '@brand/logos/logo-principal-makido.png';
import { Link } from 'react-router';

import { useNow } from '@/shared/hooks/use-now';

import {
  commandsAtStep,
  type KitchenCommand,
} from '../../domain/kitchen-command';
import { computeStats } from '../../domain/kitchen-stats';
import { CommandSection } from '../components/CommandSection';
import { StatsBar } from '../components/StatsBar';
import { SushiStreak } from '../components/SushiStreak';
import { ViewFilter } from '../components/ViewFilter';
import { useKitchenCommands } from '../hooks/use-kitchen-commands';
import { type KitchenView, useKitchenView } from '../hooks/use-kitchen-view';

const titles: Record<KitchenView, string> = {
  all: 'Commandes',
  comptoir: 'Comptoir',
  cuisine: 'Cuisine',
};

export function KitchenPage() {
  const { areStatsVisible, setView, toggleStats, view } = useKitchenView();
  const now = useNow();
  const {
    advance,
    commands,
    failedReference,
    isConnected,
    loadState,
    pending,
    retry,
  } = useKitchenCommands();

  const stats = computeStats(commands, now);
  const sectionProps = {
    failedReference,
    now,
    onAdvance: (command: KitchenCommand) => {
      void advance(command);
    },
    pending,
  };

  return (
    <div className="mx-auto flex max-w-[120rem] flex-col gap-5 p-4 lg:p-6">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link aria-label="Accueil Makido" to="/">
          <img alt="" className="h-16 w-auto" src={logo} />
        </Link>
        <h1 className="flex-1 text-3xl font-semibold">{titles[view]}</h1>
        <button
          className="min-h-14 rounded-full border border-line bg-panel px-5 font-medium"
          type="button"
          onClick={toggleStats}
        >
          {areStatsVisible ? 'Masquer les stats' : 'Afficher les stats'}
        </button>
        <ViewFilter value={view} onChange={setView} />
      </header>

      {!isConnected && (
        <p
          className="rounded-2xl border border-brand bg-[#2a1112] p-4 text-center text-lg"
          role="alert"
        >
          Connexion perdue : les nouvelles commandes n’arrivent plus.
          Reconnexion en cours…
        </p>
      )}

      {loadState === 'loading' && (
        <p className="py-20 text-center text-lg text-muted" role="status">
          Chargement…
        </p>
      )}
      {loadState === 'error' && (
        <div className="flex flex-col items-center gap-5 py-20" role="alert">
          <p className="text-lg">Impossible de charger les commandes.</p>
          <button
            className="min-h-14 rounded-xl bg-brand px-8 text-lg font-semibold text-white"
            type="button"
            onClick={retry}
          >
            Réessayer
          </button>
        </div>
      )}
      {loadState === 'success' && (
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          {areStatsVisible && <SushiStreak streak={stats.streak} />}
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            {areStatsVisible && <StatsBar stats={stats} />}
            <main
              className={`grid gap-6 ${view === 'all' ? 'lg:grid-cols-2' : ''}`}
            >
              {view !== 'comptoir' && (
                <CommandSection
                  {...sectionProps}
                  commands={commandsAtStep(commands, 'PREPARING')}
                  emptyText="Aucune commande à préparer."
                  title="À préparer"
                />
              )}
              {view !== 'cuisine' && (
                <CommandSection
                  {...sectionProps}
                  commands={commandsAtStep(commands, 'READY')}
                  emptyText="Aucune commande à remettre."
                  title="Prêtes à récupérer"
                />
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
}
