"use client";

import Image from "next/image";
import { PlayerCard } from "../game/types";

interface PlayerCardViewProps {
    player: PlayerCard;
    small?: boolean;
}

export function PlayerCardView({ player, small }: PlayerCardViewProps) {
    const width = small ? 130 : 260;
    const height = small ? 190 : 380; // oranı kartına göre ayarla

    return (
        <div
            style={{
                position: "relative",
                width,
                height,
            }}
        >
            <Image
                src={player.imageUrl}
                alt={player.name}
                fill
                sizes={`${width}px`}
                style={{ objectFit: "contain" }}
                priority={false}
            />
        </div>
    );
}
