export default function PropertyDetailLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="-mt-24 bg-ink pt-24">
        <div className="mx-auto max-w-7xl px-6 pb-36 pt-16 lg:px-10 lg:pb-44 lg:pt-24">
          <div className="h-3 w-48 animate-pulse bg-ivory/10" />
          <div className="mt-10 h-3 w-64 animate-pulse bg-gold/25" />
          <div className="mt-6 h-14 w-[min(640px,90%)] animate-pulse bg-ivory/10" />
          <div className="mt-4 h-14 w-[min(420px,70%)] animate-pulse bg-ivory/10" />
        </div>
      </div>
      <div className="mx-auto -mt-28 max-w-7xl px-6 lg:-mt-36 lg:px-10">
        <div className="aspect-[4/3] animate-pulse bg-[#2a2620] md:aspect-[21/10]" />
      </div>
    </div>
  );
}
