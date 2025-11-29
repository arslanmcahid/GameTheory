// src/app/game/types.ts

// Basit pozisyon seti – istersen genişletebilirsin
export type Position = "GK" | "DEF" | "MID" | "FWD";

export type PlayerCategory = "LEGEND" | "STAR" | "WONDERKID";

export interface PlayerStats {
  pace: number;      // Hız
  shooting: number;  // Şut
  passing: number;   // Pas
  dribbling: number; // Dribbling
  defending: number; // Defans
  physical: number;  // Fizik Gücü
}

export interface PlayerCard {
  id: string;
  name: string;
  rating: number;
  position: Position;
  club: string;
  nation: string;
  category: PlayerCategory;
  stats: PlayerStats;
  imageUrl: string; // /cards/messi.png gibi
}

export interface GameConfig {
  startingBudget: number;
  maxCardsPerManager: number;
}

export type ManagerId = "manager1" | "manager2";

export interface ManagerState {
  id: ManagerId;
  name: string;
  budget: number;
  squad: PlayerCard[];
}

export interface AuctionState {
  currentIndex: number;
  currentBid: number;
  currentLeader: ManagerId | null;
  finished: boolean;
  deck: PlayerCard[];
  managers: Record<ManagerId, ManagerState>;
}
