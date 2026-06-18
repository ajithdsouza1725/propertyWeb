"use client";

import { useState, useCallback, useMemo } from "react";
import { Search, ChevronDown, ChevronUp } from "lucide-react";

/* ── Types ─────────────────────────────────────────── */
type Group = "guest" | "ops" | "stage";
interface Member {
  name: string;
  note?: string;
  phone?: string;
  pending?: boolean;
  slotLabel?: string;
}
interface Committee {
  name: string;
  group: Group;
  groupLabel: string;
  members: Member[];
}

/* ── Data ──────────────────────────────────────────── */
const committees: Committee[] = [
  {
    name: "Audience Committee",
    group: "guest",
    groupLabel: "Guest experience",
    members: [
      { name: "Thushanth", phone: "9113696831" },
      { name: "Pawan", phone: "9035564022" },
      { name: "Veena", phone: "9035298470" },
      { name: "Soumya", phone: "7483574199" },
      { name: "Darshak", phone: "9035298471" },
      { name: "Pratham", phone: "9035298477" },
      { name: "Ashalatha", phone: "8310448574" },
      { name: "Sonika", phone: "9535585509" },
      { name: "Medha", phone: "9036013792" },
      { name: "Humaid", phone: "9035564028" },
      { name: "Khamal", phone: "9035297769" },
      { name: "Akshitha", phone: "9035067823" },
      { name: "Vaishnavi", phone: "9035067822" },
      { name: "Keerthana", phone: "7204097101" },
      { name: "Falvia", phone: "8792476267" },
    ],
  },
  {
    name: "Escort Committee",
    group: "guest",
    groupLabel: "Guest experience",
    members: [
      { name: "Nikitha", phone: "9036392625" },
      { name: "Cyril", phone: "9035298475" },
      { name: "Likith", phone: "9036013790" },
      { name: "Joel", phone: "9448868311" },
      { name: "Maxim", phone: "9845607725" },
      { name: "Savil", phone: "9845963470" },
    ],
  },
  {
    name: "Protocol Committee",
    group: "guest",
    groupLabel: "Guest experience",
    members: [
      { name: "Keerthan", note: "PA", phone: "9481309163" },
      { name: "Anchal", phone: "8792051103" },
      { name: "Sruthi", phone: "9035247581" },
      { name: "Likith", phone: "9036013790" },
      { name: "Nikitha", phone: "9036392625" },
      { name: "Cyril", phone: "9035298475" },
      { name: "Shaina Dsouza", phone: "9916065922" },
      { name: "Chithara", pending: true },
    ],
  },
  {
    name: "Hospitality Committee",
    group: "guest",
    groupLabel: "Guest experience",
    members: [
      { name: "Prithviraj", phone: "8867314097" },
      { name: "Gaurav", phone: "9035298473" },
      { name: "Ramakrishna", phone: "9035297768" },
      { name: "Pratham", phone: "9035298477" },
    ],
  },
  {
    name: "Registration Committee",
    group: "ops",
    groupLabel: "Operations & logistics",
    members: [
      { name: "Ajith", phone: "9535880759" },
      { name: "Puneeth", note: "Digital", phone: "9740913107" },
      { name: "Raneesh", phone: "8861532697" },
      { name: "Rajesh", phone: "8861532697" },
      { name: "Sudharshan", phone: "8861532697" },
      { name: "Fahad", phone: "8861532697" },
      { name: "Akshay", phone: "8861532697" },
      { name: "Sahana", phone: "8861532697" },
      { name: "Anchal", phone: "8861532697" },
      { name: "Rakshitha", phone: "8861532697" },
      { name: "Rakshith", phone: "8861532697" },
    ],
  },
  {
    name: "Venue Ops Committee",
    group: "ops",
    groupLabel: "Operations & logistics",
    members: [
      { name: "Puneeth", note: "Safety", phone: "8971378150" },
    ],
  },
  {
    name: "Technical Committee",
    group: "ops",
    groupLabel: "Operations & logistics",
    members: [
      { name: "Raneesh", phone: "8861532697" },
      { name: "Ajith", phone: "9535880759" },
    ],
  },
  {
    name: "Stage Committee",
    group: "stage",
    groupLabel: "Stage & show",
    members: [
      { name: "Shaina Dsouza", phone: "9916065922" },
      { name: "Chithara", pending: true },
    ],
  },
  {
    name: "Operations Committee",
    group: "ops",
    groupLabel: "Operations & logistics",
    members: [
      { name: "Latheesh", note: "HR", phone: "7760479111" },
      { name: "Shruthi", phone: "9035247581" },
      { name: "Chithara", phone: "9591124755" },
      { name: "2 slots open", slotLabel: "—" },
    ],
  },
  {
    name: "Transport Committee",
    group: "ops",
    groupLabel: "Operations & logistics",
    members: [],
  },
];

const groupColors: Record<Group, { dot: string; badge: string; border: string; phoneBg: string; phoneText: string }> = {
  guest: {
    dot: "bg-amber-400",
    badge: "bg-amber-400/10 text-amber-600",
    border: "border-amber-400/40",
    phoneBg: "bg-amber-50",
    phoneText: "text-amber-700",
  },
  ops: {
    dot: "bg-orange-400",
    badge: "bg-orange-400/10 text-orange-600",
    border: "border-orange-400/40",
    phoneBg: "bg-orange-50",
    phoneText: "text-orange-700",
  },
  stage: {
    dot: "bg-rose-400",
    badge: "bg-rose-400/10 text-rose-600",
    border: "border-rose-400/40",
    phoneBg: "bg-rose-50",
    phoneText: "text-rose-700",
  },
};

function formatPhone(p: string) {
  if (p.length === 10) return `${p.slice(0, 5)} ${p.slice(5)}`;
  return p;
}

/* ── Page ──────────────────────────────────────────── */
export default function CommitteePage() {
  const [openSet, setOpenSet] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState("");

  const toggle = useCallback((i: number) => {
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }, []);

  const expandAll = useCallback(() => {
    setOpenSet(new Set(committees.map((_, i) => i)));
  }, []);
  const collapseAll = useCallback(() => setOpenSet(new Set()), []);

  const filtered = useMemo(() => {
    if (!query.trim()) return committees.map((c, i) => ({ ...c, idx: i }));
    const q = query.toLowerCase().replace(/\s+/g, "");
    return committees
      .map((c, i) => ({ ...c, idx: i }))
      .filter((c) => {
        const text = [
          c.name,
          c.groupLabel,
          ...c.members.map((m) => `${m.name} ${m.phone ?? ""} ${m.note ?? ""}`),
        ]
          .join(" ")
          .toLowerCase()
          .replace(/\s+/g, "");
        return text.includes(q);
      });
  }, [query]);

  const totalMembers = committees.reduce((s, c) => s + c.members.filter((m) => !m.slotLabel).length, 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950">
      {/* Hero */}
      <header className="relative overflow-hidden px-6 pb-28 pt-24 text-center">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_50%_-10%,rgba(232,193,90,.18),transparent_65%)]" />
        <div className="relative mx-auto max-w-3xl">
          <div className="mb-6 flex items-center justify-center gap-3">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-400" />
            <span className="text-[11px] font-semibold uppercase tracking-[.42em] text-amber-400">
              Rohan Corporation presents
            </span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-400" />
          </div>
          <h1 className="font-serif text-5xl font-semibold tracking-tight text-white sm:text-7xl">
            SRK Event
            <br />
            <span className="italic text-amber-400">Committee Directory</span>
          </h1>
          <p className="mt-5 text-sm font-light tracking-wider text-gray-400">
            The complete organizing structure — every committee, every member, every contact.
          </p>
          <div className="mt-10 flex justify-center divide-x divide-amber-400/25">
            <div className="px-8">
              <div className="font-serif text-4xl font-bold text-amber-400">{committees.length}</div>
              <div className="mt-1 text-[10.5px] font-medium uppercase tracking-[.22em] text-gray-500">Committees</div>
            </div>
            <div className="px-8">
              <div className="font-serif text-4xl font-bold text-amber-400">{totalMembers}</div>
              <div className="mt-1 text-[10.5px] font-medium uppercase tracking-[.22em] text-gray-500">Members</div>
            </div>
            <div className="px-8">
              <div className="font-serif text-4xl font-bold text-amber-400">3</div>
              <div className="mt-1 text-[10.5px] font-medium uppercase tracking-[.22em] text-gray-500">Groups</div>
            </div>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="relative z-10 mx-auto -mt-12 max-w-5xl px-6">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-gray-900/80 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[11.5px] font-medium text-gray-400">
              <span className="size-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(232,193,90,.5)]" />
              Guest experience
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[11.5px] font-medium text-gray-400">
              <span className="size-2 rounded-full bg-orange-400 shadow-[0_0_8px_rgba(210,154,74,.5)]" />
              Operations & logistics
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[11.5px] font-medium text-gray-400">
              <span className="size-2 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(226,160,107,.5)]" />
              Stage & show
            </span>
          </div>

          <label className="flex flex-1 items-center gap-2 rounded-full border border-white/10 bg-white/[.03] px-4 py-2 transition-colors focus-within:border-amber-400 focus-within:bg-amber-400/5">
            <Search className="size-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search name, committee or number..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full border-none bg-transparent text-sm text-white placeholder:text-gray-500 focus:outline-none"
            />
          </label>

          <div className="ml-auto flex gap-2">
            <button
              onClick={expandAll}
              className="rounded-full border border-white/15 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-wider text-gray-400 transition-all hover:-translate-y-px hover:border-amber-400 hover:text-amber-400 hover:shadow-[0_6px_18px_-8px_rgba(232,193,90,.4)]"
            >
              Expand all
            </button>
            <button
              onClick={collapseAll}
              className="rounded-full border border-white/15 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-wider text-gray-400 transition-all hover:-translate-y-px hover:border-amber-400 hover:text-amber-400 hover:shadow-[0_6px_18px_-8px_rgba(232,193,90,.4)]"
            >
              Collapse all
            </button>
          </div>
        </div>
      </div>

      {/* Spine */}
      <div className="mt-14 text-center">
        <div className="relative mx-auto inline-block rounded-2xl border border-amber-400 bg-gray-900 px-10 py-5 shadow-[0_0_40px_-10px_rgba(232,193,90,.35)]">
          <span className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rotate-45 border border-amber-400 bg-gray-950" />
          <span className="absolute -right-1 top-1/2 size-2 -translate-y-1/2 rotate-45 border border-amber-400 bg-gray-950" />
          <div className="font-serif text-2xl font-semibold text-white">SRK Event Organizing Committee</div>
          <div className="mt-1 text-[10.5px] font-semibold uppercase tracking-[.3em] text-amber-400">Central coordination</div>
        </div>
        <div className="mx-auto h-10 w-px bg-gradient-to-b from-amber-400 to-white/15" />
        <p className="mt-3 text-xs tracking-wider text-gray-500">
          Click any committee to reveal its members & contacts
        </p>
      </div>

      {/* Grid */}
      <main className="mx-auto mt-6 grid max-w-5xl grid-cols-1 gap-4 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => {
          const isOpen = openSet.has(c.idx);
          const colors = groupColors[c.group];
          return (
            <section
              key={c.idx}
              className={`overflow-hidden rounded-2xl border bg-gray-900/80 transition-all duration-300 ${
                isOpen ? `${colors.border} shadow-xl` : "border-white/[.08] hover:-translate-y-0.5 hover:border-white/15"
              }`}
            >
              <button
                onClick={() => toggle(c.idx)}
                className="flex w-full items-center gap-3 p-5 text-left transition-colors hover:bg-white/[.02]"
              >
                <div className={`absolute left-0 top-3 bottom-3 w-0.5 rounded-full ${colors.dot}`} />
                <div className="min-w-0 flex-1">
                  <span className="block font-serif text-xl font-semibold text-white">{c.name}</span>
                  <span className="mt-1 flex items-center gap-2 text-[10.5px] uppercase tracking-[.16em] text-gray-500">
                    <span className={`size-1.5 rounded-full ${colors.dot}`} />
                    {c.groupLabel} · {c.members.filter((m) => !m.slotLabel).length} members
                  </span>
                </div>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full border transition-all ${
                    isOpen
                      ? `${colors.border} ${colors.badge}`
                      : "border-white/15 text-gray-500"
                  }`}
                >
                  {isOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </span>
              </button>

              <div
                className={`grid transition-[grid-template-rows] duration-500 ease-out ${
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden">
                  {c.members.length === 0 ? (
                    <div className="border-t border-white/[.08] px-5 py-5 text-sm italic text-gray-500">
                      Members yet to be assigned
                    </div>
                  ) : (
                    <ul className="border-t border-white/[.08]">
                      {c.members.map((m, mi) => (
                        <li
                          key={mi}
                          className={`flex items-center justify-between gap-3 px-5 py-3 text-sm ${
                            mi > 0 ? "border-t border-white/[.06]" : ""
                          }`}
                        >
                          <span className="text-gray-400">
                            {m.name}
                            {m.note && (
                              <small className="ml-1 text-[11.5px] text-gray-600">({m.note})</small>
                            )}
                          </span>
                          {m.slotLabel ? (
                            <span className="text-xs italic text-gray-600">{m.slotLabel}</span>
                          ) : m.pending ? (
                            <span className="text-xs italic text-gray-600">number pending</span>
                          ) : m.phone ? (
                            <a
                              href={`tel:${m.phone}`}
                              className={`rounded-lg px-3 py-1 text-xs font-semibold tabular-nums transition-all hover:-translate-y-px ${colors.phoneBg} ${colors.phoneText}`}
                            >
                              {formatPhone(m.phone)}
                            </a>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[.08] py-8 text-center">
        <div className="mb-4 flex items-center justify-center gap-3">
          <span className="h-px w-10 bg-white/15" />
          <span className="size-1.5 rotate-45 border border-amber-400" />
          <span className="h-px w-10 bg-white/15" />
        </div>
        <p className="text-[11.5px] font-semibold uppercase tracking-[.12em] text-amber-400">
          SRK Event · Rohan Corporation
        </p>
        <p className="mt-2 text-[11.5px] uppercase tracking-[.12em] text-gray-600">
          Click to expand · Tap any number to call
        </p>
      </footer>
    </div>
  );
}
