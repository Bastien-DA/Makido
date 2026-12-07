import { createContext, type ReactNode, useContext } from 'react';

import type { Dependencies } from './create-dependencies';

const DependenciesContext = createContext<Dependencies | null>(null);

interface DependenciesProviderProps {
  children: ReactNode;
  dependencies: Dependencies;
}

export function DependenciesProvider({
  children,
  dependencies,
}: Readonly<DependenciesProviderProps>) {
  return (
    <DependenciesContext value={dependencies}>{children}</DependenciesContext>
  );
}

export function useDependencies(): Dependencies {
  const dependencies = useContext(DependenciesContext);
  if (!dependencies) {
    throw new Error(
      'useDependencies doit être utilisé dans DependenciesProvider.',
    );
  }

  return dependencies;
}
