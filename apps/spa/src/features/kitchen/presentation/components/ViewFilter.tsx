import type { KitchenView } from '../hooks/use-kitchen-view';

const views: { label: string; value: KitchenView }[] = [
  { label: 'Tout', value: 'all' },
  { label: 'Cuisine', value: 'cuisine' },
  { label: 'Comptoir', value: 'comptoir' },
];

interface ViewFilterProps {
  onChange: (view: KitchenView) => void;
  value: KitchenView;
}

export function ViewFilter({ onChange, value }: Readonly<ViewFilterProps>) {
  return (
    <fieldset className="flex rounded-full border border-line bg-panel p-1">
      <legend className="sr-only">Vue affichée</legend>
      {views.map((view) => (
        <label
          key={view.value}
          className="relative flex min-h-12 cursor-pointer items-center rounded-full px-5 font-medium has-checked:bg-brand has-checked:text-white"
        >
          <input
            checked={value === view.value}
            className="sr-only"
            name="kitchen-view"
            type="radio"
            value={view.value}
            onChange={() => {
              onChange(view.value);
            }}
          />
          {view.label}
        </label>
      ))}
    </fieldset>
  );
}
