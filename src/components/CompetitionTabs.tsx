"use client";

import { Competition } from "@/lib/football-data";

type Props = {
  competitions: Competition[];
  selected: string;
  onSelect: (code: string) => void;
};

export default function CompetitionTabs({ competitions, selected, onSelect }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {competitions.map((competition) => {
        const active = selected === competition.code;
        return (
          <button
            key={competition.code}
            type="button"
            onClick={() => onSelect(competition.code)}
            className={`rounded-lg border px-3 py-2 text-sm transition ${
              active ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-blue-400"
            }`}
          >
            {competition.name}
          </button>
        );
      })}
    </div>
  );
}
