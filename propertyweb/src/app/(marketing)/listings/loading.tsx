export default function ListingsLoading() {
  return (
    <div className="bg-background" aria-busy="true" aria-label="Loading listings">
      <div className="-mt-24 bg-ink pt-24">
        <div className="mx-auto max-w-7xl px-6 pb-20 pt-16 lg:px-10 lg:pb-28 lg:pt-24">
          <div className="h-2.5 w-40 animate-pulse bg-ivory/10" />
          <div className="mt-8 h-14 w-[min(32rem,80%)] animate-pulse bg-ivory/10" />
          <div className="mt-6 h-2.5 w-56 animate-pulse bg-gold/25" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-12 lg:px-10">
        <aside className="hidden space-y-6 lg:col-span-3 lg:block">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 bg-muted/70" />
          ))}
        </aside>
        <section className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <div className="skeleton aspect-[4/3]" />
              <div className="mt-5 h-2.5 w-24 bg-muted" />
              <div className="mt-3 h-6 w-[80%] bg-muted" />
              <div className="mt-5 h-px bg-border" />
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
