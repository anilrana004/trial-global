/**
 * Lightweight InternetIdentityProvider wrapper.
 * The ICP agent is initialised lazily inside useActor, so this provider
 * is a simple pass-through wrapper that keeps the component tree compatible.
 */
export function InternetIdentityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
