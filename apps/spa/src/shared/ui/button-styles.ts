const base =
  'inline-flex min-h-14 items-center justify-center gap-3 rounded-full px-6 text-base font-medium whitespace-nowrap @xl:px-8 @xl:text-lg';

export const buttonStyles = {
  cream: `${base} bg-cream text-onyx`,
  outline: `${base} border border-line bg-panel/90 text-cream`,
  primary: `${base} bg-linear-to-b from-brand to-[#cc0d19] text-white shadow-lg shadow-brand/20 ring-1 ring-white/20 ring-inset disabled:from-panel disabled:to-panel disabled:text-muted disabled:shadow-none`,
};
