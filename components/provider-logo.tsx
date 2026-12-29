/** The provider's first letter on a plain tile. */
export function ProviderLogo({ provider, className = 'h-9 w-9' }: { provider: string; className?: string }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-lg bg-muted font-semibold uppercase text-muted-foreground ${className}`}>
      {provider.slice(0, 1)}
    </span>
  );
}
