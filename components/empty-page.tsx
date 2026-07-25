export function EmptyPage({ title }: { title: string }) {
  return (
    <section className="h-full min-h-[calc(100vh-137px)]" aria-label={`${title} workspace`}>
      <h2 className="sr-only">{title}</h2>
    </section>
  );
}
