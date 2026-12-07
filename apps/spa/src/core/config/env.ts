interface AppConfig {
  apiUrl: string;
  useMocks: boolean;
}

const env = import.meta.env as Record<string, string | undefined>;

/** The only place where the environment is read, see .env.development */
export const config: AppConfig = {
  apiUrl: env.VITE_API_URL ?? '/api',
  useMocks: env.VITE_USE_MOCKS === 'true',
};
