"use client";

import { Competition } from "@/lib/football-data";

type Props = {
  competitions: Competition[];
  selected: string;
  onSelect: (code: string) => void;
};

export default function CompetitionTabs({ competitions, selected, onSelect }: Props) {
  const selectedIndex = Math.max(
    0,
    competitions.findIndex((competition) => competition.code === selected),
  );

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white/90 p-1.5 shadow-sm shadow-gray-200/70 backdrop-blur">
      <div className="relative flex min-w-max gap-1.5">
        <span
          className="absolute bottom-0 left-[1.375rem] h-0.5 w-14 rounded-full bg-cyan-600 transition-transform duration-300 ease-out"
          style={{ transform: `translateX(calc(${selectedIndex} * (6.25rem + 0.375rem)))` }}
          aria-hidden="true"
        />
        {competitions.map((competition) => {
          const active = selected === competition.code;
          return (
            <button
              key={competition.code}
              type="button"
              onClick={() => onSelect(competition.code)}
              className={`group relative z-10 flex min-w-[6.25rem] items-center justify-center gap-2 rounded-xl px-3 pb-3 pt-2 text-sm font-semibold transition ${
                active ? "text-cyan-700" : "text-gray-600 hover:bg-gray-100 hover:text-gray-950"
              }`}
              aria-pressed={active}
            >
              {competition.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={competition.logoUrl}
                  alt=""
                  className={`h-5 w-5 shrink-0 object-contain transition ${active ? "opacity-100" : "opacity-75 group-hover:opacity-100"}`}
                />
              )}
              {competition.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
