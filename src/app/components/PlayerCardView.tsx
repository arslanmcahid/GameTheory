// src/app/components/PlayerCardView.tsx
"use client";

import React from "react";
import { PlayerCard } from "../game/types";

interface Props {
  player: PlayerCard;
  highlight?: boolean;
}

export function PlayerCardView({ player, highlight }: Props) {
  const { stats } = player;

  return (
    <div
      className={[
        "w-[180px] rounded-2xl border p-3 text-slate-50",
        "bg-gradient-to-b from-slate-900 to-slate-950",
        highlight
          ? "border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.6)]"
          : "border-slate-700",
      ].join(" ")}
    >
      <div className="relative">
        <img
          src={player.imageUrl}
          alt={player.name}
          className="w-full aspect-[3/4] object-cover rounded-xl"
        />

        <div className="absolute top-2 left-2 rounded-full bg-black/75 px-2 py-1 text-xs font-semibold">
          OVR {player.rating}
        </div>

        <div className="absolute bottom-2 left-2 rounded-full bg-black/75 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide">
          {player.position}
        </div>
      </div>

      <div className="mt-2 flex flex-col gap-1">
        <div className="text-sm font-semibold truncate">{player.name}</div>
        <div className="text-[11px] text-slate-300 flex flex-wrap gap-x-1">
          <span>{player.club}</span>
          <span>·</span>
          <span>{player.nation}</span>
        </div>
        <div className="mt-1 text-[10px] uppercase tracking-wide">
          <span
            className={
              "rounded-full px-2 py-[2px] text-[10px] font-semibold " +
              (player.category === "LEGEND"
                ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/60"
                : player.category === "STAR"
                ? "bg-sky-500/20 text-sky-300 border border-sky-500/60"
                : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/60")
            }
          >
            {player.category}
          </span>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1 text-[10px]">
          <Stat label="PAC" value={stats.pace} />
          <Stat label="SHO" value={stats.shooting} />
          <Stat label="PAS" value={stats.passing} />
          <Stat label="DRI" value={stats.dribbling} />
          <Stat label="DEF" value={stats.defending} />
          <Stat label="PHY" value={stats.physical} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline justify-between rounded-md bg-slate-900/80 px-2 py-1">
      <span className="font-semibold">{value}</span>
      <span className="text-[9px] text-slate-400">{label}</span>
    </div>
  );
}
