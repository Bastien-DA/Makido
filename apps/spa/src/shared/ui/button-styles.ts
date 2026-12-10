const base =
  'inline-flex min-h-16 items-center justify-center gap-3 rounded-xl px-6 text-lg font-medium whitespace-nowrap @xl:px-8';

/** At most one primary button per screen: the next step of the order */
export const buttonStyles = {
  cream: `${base} bg-cream text-onyx`,
  outline: `${base} border border-line bg-panel text-cream`,
  primary: `${base} bg-brand text-white active:bg-brand-dark disabled:bg-raised disabled:text-muted`,
};
