import { Navigate, useNavigate } from 'react-router';

import { paths } from '@/shared/paths';
import { BackLink } from '@/shared/ui/BackLink';
import { buttonStyles } from '@/shared/ui/button-styles';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

import type { ServiceMode } from '../../domain/cart';

import { useCart } from '../CartContext';

const modes: { icon: IconName; label: string; value: ServiceMode }[] = [
  { icon: 'table', label: 'Sur place', value: 'EAT_IN' },
  { icon: 'bag', label: 'À emporter', value: 'TAKE_AWAY' },
];

export function ServiceModePage() {
  const { cart, chooseServiceMode } = useCart();
  const navigate = useNavigate();

  if (cart.lines.length === 0) {
    return <Navigate to={paths.cart} replace />;
  }

  return (
    <Screen
      subtitle="Choisissez votre mode de commande"
      title="Sur place ou à emporter ?"
      footer={
        <>
          <BackLink to={paths.cart} />
          <button
            className={buttonStyles.primary}
            disabled={cart.serviceMode === null}
            type="button"
            onClick={() => {
              void navigate(paths.payment);
            }}
          >
            Suivant
            <Icon name="arrow-right" />
          </button>
        </>
      }
    >
      <div className="grid min-h-full content-center">
        <fieldset className="grid grid-cols-2 gap-4">
          <legend className="sr-only">Mode de commande</legend>
          {modes.map((mode) => (
            <label
              key={mode.value}
              className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-5 rounded-2xl border-2 border-line/60 bg-panel text-xl font-medium has-checked:border-brand has-checked:bg-[#2a1112] @xl:text-2xl"
            >
              <input
                checked={cart.serviceMode === mode.value}
                className="sr-only"
                name="service-mode"
                type="radio"
                value={mode.value}
                onChange={() => {
                  chooseServiceMode(mode.value);
                }}
              />
              <Icon name={mode.icon} className="size-20 @xl:size-24" />
              {mode.label}
            </label>
          ))}
        </fieldset>
      </div>
    </Screen>
  );
}
