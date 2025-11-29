// app/game/generators.ts

import { PlayerCard } from "./types";
import {
  PlayerTemplate,
  STAR_PLAYERS,
  REGULAR_PLAYERS,
  PROSPECT_PLAYERS,
} from "./assets";

let idCounter = 1;
const nextId = () => (idCounter++).toString();

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fromTemplate(t: PlayerTemplate): PlayerCard {
  return {
    id: nextId(),
    name: t.name,
    rating: t.rating,
    position: t.position,
    club: t.club,
    country: t.country,
    category: t.category,
  };
}

function drawRandomDistinct<T>(pool: T[], count: number): T[] {
  const copy = [...pool];
  const result: T[] = [];
  const n = Math.min(count, copy.length);

  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    result.push(copy[idx]);
    copy.splice(idx, 1);
  }

  return result;
}

export function generateRoundPool(
  starCount: number,
  regularCount: number,
  prospectCount: number
) {
  // her raund için asset listelerinden rastgele seçim yapıyoruz
  const starTemplates = drawRandomDistinct(STAR_PLAYERS, starCount);
  const regularTemplates = drawRandomDistinct(REGULAR_PLAYERS, regularCount);
  const prospectTemplates = drawRandomDistinct(
    PROSPECT_PLAYERS,
    prospectCount
  );

  const starPool = starTemplates.map(fromTemplate);
  const regularPool = regularTemplates.map(fromTemplate);
  const prospectPool = prospectTemplates.map(fromTemplate);

  return { starPool, regularPool, prospectPool };
}
