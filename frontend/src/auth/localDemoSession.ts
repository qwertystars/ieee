export function isLocalDemoSession(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_LOCAL_DEMO_LOGIN === 'true'
}
