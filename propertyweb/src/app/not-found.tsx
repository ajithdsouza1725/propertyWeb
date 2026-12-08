import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grain relative grid min-h-dvh place-items-center overflow-hidden bg-ink px-6 py-16 text-ivory">
      <span
        aria-hidden
        className="text-outline pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-light leading-none opacity-40"
        style={{ fontSize: "clamp(10rem, 34vw, 30rem)" }}
      >
        404
      </span>
      <div className="relative text-center">
        <p className="eyebrow text-gold">Address not found</p>
        <h1 className="display-headline mt-6 text-ivory" style={{ fontSize: "clamp(2.4rem, 5vw, 4.2rem)" }}>
          This door <em className="text-gradient">leads nowhere</em>
        </h1>
        <div className="gold-rule mx-auto mt-10 w-32" />
        <p className="mx-auto mt-8 max-w-sm text-sm leading-7 text-ivory/55">
          The page may have moved, or the listing is no longer available.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link href="/" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">Return home</Link>
          <Link href="/listings" className="btn-lux-outline text-ivory">All properties</Link>
        </div>
      </div>
    </div>
  );
}
