import { useSearchParams } from 'react-router';

export type KitchenView = 'all' | 'comptoir' | 'cuisine';

/** The display is in the URL: each screen can be bookmarked with its own */
export function useKitchenView() {
  const [params, setParams] = useSearchParams();
  const param = params.get('vue');
  const view: KitchenView =
    param === 'cuisine' || param === 'comptoir' ? param : 'all';

  const areStatsVisible = params.get('stats') !== 'non';

  const setParam = (name: string, value: null | string) => {
    const next = new URLSearchParams(params);
    if (value === null) {
      next.delete(name);
    } else {
      next.set(name, value);
    }
    setParams(next, { replace: true });
  };

  const setView = (next: KitchenView) => {
    setParam('vue', next === 'all' ? null : next);
  };

  const toggleStats = () => {
    setParam('stats', areStatsVisible ? 'non' : null);
  };

  return { areStatsVisible, setView, toggleStats, view };
}
