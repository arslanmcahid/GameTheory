"use client";

import React, { useMemo, useState, useEffect } from "react";
import { PlayerCard } from "./game/types";
import { PLAYER_DECK } from "./game/assets";
import { PlayerCardView } from "./components/PlayerCardView";

type AuctionType = "ENGLISH" | "FIRST_PRICE" | "DUTCH";

interface PlayerState {
    name: string;
    money: number;
    squad: PlayerCard[];
}

interface RoundOutcome {
    card: PlayerCard;
    auctionType: AuctionType;
    humanBid: number;
    botBid: number;
    pricePaid: number;
    winner: "HUMAN" | "BOT" | "NONE";
}

interface GameState {
    deck: PlayerCard[];
    index: number;
    auctionType: AuctionType;
    human: PlayerState;
    bot: PlayerState;
    lastOutcome?: RoundOutcome;
    gameOver: boolean;
}

interface DutchState {
    price: number;
    botAcceptPrice: number;
    active: boolean;
}

const INITIAL_MONEY = 100;
const MIN_BID = 5;
const BID_STEP = 5;
const AUCTION_TYPES: AuctionType[] = ["ENGLISH", "FIRST_PRICE", "DUTCH"];

function randomAuctionType(): AuctionType {
    return AUCTION_TYPES[Math.floor(Math.random() * AUCTION_TYPES.length)];
}

function initialGameState(): GameState {
    return {
        deck: PLAYER_DECK,
        index: 0,
        auctionType: randomAuctionType(),
        human: {
            name: "You (Attack manager)",
            money: INITIAL_MONEY,
            squad: [],
        },
        bot: {
            name: "AI (Control & Defence)",
            money: INITIAL_MONEY,
            squad: [],
        },
        lastOutcome: undefined,
        gameOver: false,
    };
}

// İnsan: Pace & Shooting ağırlıklı
function humanValue(card: PlayerCard): number {
    const s = card.stats;
    return (
        0.35 * s.pace +
        0.35 * s.shooting +
        0.15 * s.dribbling +
        0.1 * s.passing +
        0.025 * s.defending +
        0.025 * s.physical
    );
}

// Bot: Control & Defence ağırlıklı
function botValue(card: PlayerCard): number {
    const s = card.stats;
    return (
        0.35 * s.passing +
        0.25 * s.dribbling +
        0.2 * s.defending +
        0.2 * s.physical
    );
}

// Botun stratejisi: değerine göre teklif üret (5M adımlar halinde, bütçe kısıtı ile)
function chooseBotBid(
    card: PlayerCard,
    type: AuctionType,
    botMoney: number
): number {
    const value = botValue(card); // ~0-100 arası
    if (botMoney < MIN_BID) return 0;

    let target: number;

    switch (type) {
        case "FIRST_PRICE":
            target = value * 0.65;
            break;
        case "DUTCH":
            target = value * 0.7;
            break;
        case "ENGLISH":
        default:
            target = value * 0.9;
            break;
    }

    let bid = Math.floor(target / BID_STEP) * BID_STEP;
    if (bid < MIN_BID) bid = 0;
    if (bid > botMoney) bid = botMoney - (botMoney % BID_STEP);
    if (bid < MIN_BID) return 0;
    return bid;
}

function auctionDescription(type: AuctionType): string {
    switch (type) {
        case "ENGLISH":
            return "English auction: Taraflar sırayla artırır; pratikte kazanan, ikinci en yüksek teklife yakın bir fiyat öder.";
        case "FIRST_PRICE":
            return "First-price sealed-bid: Herkes gizli teklif verir, en yüksek teklifi veren kazanır ve kendi teklifini öder.";
        case "DUTCH":
            return "Dutch auction: Fiyat yüksekten başlar ve adım adım düşer. Biri 'al' dediği anda saat durur ve o anki fiyatı öder.";
        default:
            return "";
    }
}

// Ortak outcome uygulayan helper
function applyOutcome(prev: GameState, outcome: RoundOutcome): GameState {
    let human = { ...prev.human };
    let bot = { ...prev.bot };
    let pricePaid = outcome.pricePaid;

    if (outcome.winner === "HUMAN") {
        if (pricePaid > human.money) pricePaid = human.money;
        human = {
            ...human,
            money: human.money - pricePaid,
            squad: [...human.squad, outcome.card],
        };
    } else if (outcome.winner === "BOT") {
        if (pricePaid > bot.money) pricePaid = bot.money;
        bot = {
            ...bot,
            money: bot.money - pricePaid,
            squad: [...bot.squad, outcome.card],
        };
    }

    const nextIndex = prev.index + 1;
    const nextCard = prev.deck[nextIndex];
    const shouldEnd =
        !nextCard || (human.money < MIN_BID && bot.money < MIN_BID);

    return {
        ...prev,
        human,
        bot,
        index: nextIndex,
        auctionType: nextCard ? randomAuctionType() : prev.auctionType,
        lastOutcome: { ...outcome, pricePaid },
        gameOver: shouldEnd,
    };
}

// HOW TO PLAY OVERLAY
function HowToPlayOverlay({ onClose }: { onClose: () => void }) {
    return (
        <div
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(15,23,42,0.92)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 50,
            }}
        >
            <div
                style={{
                    maxWidth: 620,
                    width: "90%",
                    background: "#020617",
                    borderRadius: 20,
                    border: "1px solid #1e293b",
                    padding: "20px 22px 18px",
                    boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
                    color: "#e5e7eb",
                    fontFamily:
                        "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        marginBottom: 10,
                    }}
                >
                    <div>
                        <h2
                            style={{
                                fontSize: 22,
                                fontWeight: 700,
                                margin: 0,
                                marginBottom: 4,
                            }}
                        >
                            How to Play – Football Auction Lab
                        </h2>
                        <p style={{ fontSize: 13, opacity: 0.9, margin: 0 }}>
                            Sen hücum odaklı menajersin, yapay zekâ ise control & defence
                            stilini seviyor. Bütçeniz 100M, aynı kartlar için farklı açık
                            artırma türlerinde teklif veriyorsunuz.
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            border: "none",
                            background: "transparent",
                            color: "#9ca3af",
                            cursor: "pointer",
                            fontSize: 22,
                            lineHeight: 1,
                            padding: "0 4px",
                        }}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(0,1fr)",
                        gap: 10,
                        fontSize: 13,
                    }}
                >
                    <div
                        style={{
                            background: "#020617",
                            borderRadius: 12,
                            border: "1px solid #1e293b",
                            padding: 10,
                        }}
                    >
                        <strong>Genel Akış</strong>
                        <ul style={{ margin: "6px 0 0", paddingLeft: 18, lineHeight: 1.5 }}>
                            <li>Her tur ekranda bir futbolcu kartı ve bir auction tipi çıkar.</li>
                            <li>Sen teklif verirsin, AI kendi değerine göre otomatik teklif üretir.</li>
                            <li>Kartı alanın bütçesinden fiyat düşer ve kadrosuna eklenir.</li>
                            <li>Para bitince veya kartlar tükenince oyun biter.</li>
                        </ul>
                    </div>

                    <div
                        style={{
                            background: "#020617",
                            borderRadius: 12,
                            border: "1px solid #1e293b",
                            padding: 10,
                        }}
                    >
                        <strong>Auction Türleri</strong>
                        <ul style={{ margin: "6px 0 0", paddingLeft: 18, lineHeight: 1.5 }}>
                            <li>
                                <b>ENGLISH:</b> Sen ve AI sayı yazarsınız. En yüksek teklifi veren
                                kazanır, yaklaşık ikinci en yüksek fiyata yakın bir bedel öder.
                            </li>
                            <li>
                                <b>FIRST_PRICE:</b> Tek seferlik gizli teklif. En yüksek teklifi veren
                                kazanır ve <u>kendi yazdığı fiyatı</u> öder.
                            </li>
                            <li>
                                <b>DUTCH:</b> Fiyat yüksekten başlar ve 5M&apos;lik adımlarla düşer.
                                &quot;Bu fiyattan al&quot; dersen kartı sen alırsın, &quot;Fiyatı
                                düşür&quot; dersen biraz daha iner. Fiyat AI&apos;ın gizli
                                eşiğinin altına düşerse kartı AI kapar.
                            </li>
                        </ul>
                    </div>
                </div>

                <div
                    style={{
                        marginTop: 12,
                        display: "flex",
                        justifyContent: "flex-end",
                    }}
                >
                    <button
                        onClick={onClose}
                        style={{
                            padding: "8px 16px",
                            borderRadius: 999,
                            border: "1px solid #38bdf8",
                            background: "#0ea5e9",
                            color: "#e5e7eb",
                            cursor: "pointer",
                            fontSize: 14,
                            fontWeight: 500,
                        }}
                    >
                        Başla / Start Game
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function HomePage() {
    const [game, setGame] = useState<GameState>(() => initialGameState());
    const [humanBidInput, setHumanBidInput] = useState("");
    const [dutchState, setDutchState] = useState<DutchState | null>(null);
    const [showHowTo, setShowHowTo] = useState(false);

    const currentCard = game.deck[game.index];

    // ilk açılışta how-to göster (localStorage ile sadece 1 kez)
    useEffect(() => {
        if (typeof window === "undefined") return;
        const seen = window.localStorage.getItem("football-auction-howto-seen");
        if (!seen) {
            setShowHowTo(true);
            window.localStorage.setItem("football-auction-howto-seen", "1");
        }
    }, []);

    // Dutch turu başlat / temizle
    useEffect(() => {
        if (!currentCard || game.gameOver) {
            setDutchState(null);
            return;
        }

        if (game.auctionType !== "DUTCH") {
            setDutchState(null);
            return;
        }

        const maxBudget = Math.max(game.human.money, game.bot.money);
        const startPrice =
            Math.max(MIN_BID, Math.floor(maxBudget / BID_STEP) * BID_STEP);

        const botThreshold = chooseBotBid(currentCard, "DUTCH", game.bot.money);

        setDutchState({
            price: startPrice,
            botAcceptPrice: botThreshold,
            active: true,
        });
    }, [game.index, game.auctionType, currentCard, game.gameOver, game.human.money, game.bot.money]);

    const computedGameOver = useMemo(() => {
        if (!currentCard) return true;
        const noMoneyLeft =
            game.human.money < MIN_BID && game.bot.money < MIN_BID;
        return game.gameOver || noMoneyLeft;
    }, [game.gameOver, game.human.money, game.bot.money, currentCard]);

    // ENGLISH + FIRST_PRICE için
    const handleSubmitBid = () => {
        if (!currentCard || computedGameOver) return;
        if (game.auctionType === "DUTCH") return;

        let humanBid = Number(humanBidInput);
        if (Number.isNaN(humanBid)) humanBid = 0;

        humanBid = Math.floor(humanBid / BID_STEP) * BID_STEP;
        if (humanBid < 0) humanBid = 0;
        if (humanBid > game.human.money) {
            humanBid = game.human.money - (game.human.money % BID_STEP);
        }
        if (humanBid < MIN_BID) humanBid = 0;

        const botBid = chooseBotBid(currentCard, game.auctionType, game.bot.money);

        const bids = [
            { who: "HUMAN" as const, bid: humanBid },
            { who: "BOT" as const, bid: botBid },
        ].sort((a, b) => b.bid - a.bid);

        let winner: "HUMAN" | "BOT" | "NONE" = "NONE";
        let pricePaid = 0;

        if (bids[0].bid >= MIN_BID) {
            winner = bids[0].who;

            if (game.auctionType === "FIRST_PRICE") {
                pricePaid = bids[0].bid;
            } else {
                const second = bids[1].bid;
                if (second >= MIN_BID) {
                    pricePaid = Math.min(bids[0].bid, second + BID_STEP);
                } else {
                    pricePaid = bids[0].bid;
                }
            }
        }

        const outcome: RoundOutcome = {
            card: currentCard,
            auctionType: game.auctionType,
            humanBid,
            botBid,
            pricePaid,
            winner,
        };

        setGame((prev) => applyOutcome(prev, outcome));
        setHumanBidInput("");
    };

    // Dutch: İnsan bu fiyattan al derse
    const handleDutchHumanAccept = () => {
        if (!currentCard || !dutchState || !dutchState.active || computedGameOver)
            return;

        const price = dutchState.price;
        if (game.human.money < price) {
            return;
        }

        const outcome: RoundOutcome = {
            card: currentCard,
            auctionType: "DUTCH",
            humanBid: price,
            botBid: dutchState.botAcceptPrice,
            pricePaid: price,
            winner: "HUMAN",
        };

        setGame((prev) => applyOutcome(prev, outcome));
        setDutchState(null);
    };

    // Dutch: Fiyatı düşür
    const handleDutchNextStep = () => {
        if (!currentCard || !dutchState || !dutchState.active || computedGameOver)
            return;

        const newPrice = dutchState.price - BID_STEP;

        if (newPrice < MIN_BID) {
            const outcome: RoundOutcome = {
                card: currentCard,
                auctionType: "DUTCH",
                humanBid: 0,
                botBid: dutchState.botAcceptPrice,
                pricePaid: 0,
                winner: "NONE",
            };
            setGame((prev) => applyOutcome(prev, outcome));
            setDutchState(null);
            return;
        }

        if (
            dutchState.botAcceptPrice >= MIN_BID &&
            newPrice <= dutchState.botAcceptPrice &&
            game.bot.money >= newPrice
        ) {
            const outcome: RoundOutcome = {
                card: currentCard,
                auctionType: "DUTCH",
                humanBid: 0,
                botBid: dutchState.botAcceptPrice,
                pricePaid: newPrice,
                winner: "BOT",
            };
            setGame((prev) => applyOutcome(prev, outcome));
            setDutchState(null);
            return;
        }

        setDutchState({ ...dutchState, price: newPrice });
    };

    const handleReset = () => {
        setGame(initialGameState());
        setHumanBidInput("");
        setDutchState(null);
    };

    const scores = useMemo(() => {
        const humanScore = game.human.squad.reduce(
            (sum, c) => sum + humanValue(c),
            0
        );
        const botScore = game.bot.squad.reduce(
            (sum, c) => sum + botValue(c),
            0
        );
        return { humanScore, botScore };
    }, [game.human.squad, game.bot.squad]);

    const pageStyle: React.CSSProperties = {
        minHeight: "100vh",
        background: "radial-gradient(circle at top, #1f2937, #020617)",
        color: "#e5e7eb",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    };

    const containerStyle: React.CSSProperties = {
        maxWidth: 1200,
        margin: "0 auto",
        padding: "32px 16px 40px",
    };

    const cardBox: React.CSSProperties = {
        borderRadius: 16,
        border: "1px solid #20263a",
        background: "#0f172a",
        padding: 16,
    };

    const currentAuctionDisabled =
        computedGameOver || !currentCard || game.auctionType === "DUTCH";

    return (
        <main style={pageStyle}>
            {showHowTo && <HowToPlayOverlay onClose={() => setShowHowTo(false)} />}

            <div style={containerStyle}>
                {/* HEADER */}
                <header style={{ textAlign: "center", marginBottom: 24 }}>
                    <h1
                        style={{
                            fontSize: 30,
                            fontWeight: 700,
                            marginBottom: 6,
                        }}
                    >
                        Human vs AI – Football Auction Lab
                    </h1>
                    <p style={{ fontSize: 14, opacity: 0.85 }}>
                        Her tur rastgele bir oyuncu ve rastgele bir açık artırma modeli
                        geliyor. Sen hücum odaklı menajersin, makine ise kontrol & defence
                        stilini seviyor.
                    </p>
                </header>

                {/* ÜST: İnsan & AI durum kartları */}
                <section
                    style={{
                        display: "flex",
                        gap: 16,
                        flexWrap: "wrap",
                        marginBottom: 20,
                    }}
                >
                    <div style={{ ...cardBox, flex: 1, minWidth: 260 }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: 4,
                            }}
                        >
                            <div>
                                <div
                                    style={{
                                        fontSize: 11,
                                        textTransform: "uppercase",
                                        opacity: 0.7,
                                    }}
                                >
                                    Human
                                </div>
                                <div style={{ fontWeight: 600 }}>{game.human.name}</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <div
                                    style={{
                                        fontSize: 11,
                                        opacity: 0.7,
                                    }}
                                >
                                    Bütçe
                                </div>
                                <div style={{ fontSize: 20, fontWeight: 700 }}>
                                    {game.human.money}M
                                </div>
                            </div>
                        </div>
                        <div
                            style={{
                                fontSize: 12,
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: 6,
                                opacity: 0.85,
                            }}
                        >
                            <span>Kart sayısı: {game.human.squad.length}</span>
                            <span>Attack score: {scores.humanScore.toFixed(1)}</span>
                        </div>
                        {game.human.squad.length > 0 && (
                            <div
                                style={{
                                    display: "flex",
                                    gap: 8,
                                    overflowX: "auto",
                                    paddingBottom: 4,
                                }}
                            >
                                {game.human.squad.map((c) => (
                                    <div key={c.id} style={{ minWidth: 130 }}>
                                        <PlayerCardView player={c} />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div style={{ ...cardBox, flex: 1, minWidth: 260 }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: 4,
                            }}
                        >
                            <div>
                                <div
                                    style={{
                                        fontSize: 11,
                                        textTransform: "uppercase",
                                        opacity: 0.7,
                                    }}
                                >
                                    AI
                                </div>
                                <div style={{ fontWeight: 600 }}>{game.bot.name}</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <div
                                    style={{
                                        fontSize: 11,
                                        opacity: 0.7,
                                    }}
                                >
                                    Bütçe
                                </div>
                                <div style={{ fontSize: 20, fontWeight: 700 }}>
                                    {game.bot.money}M
                                </div>
                            </div>
                        </div>
                        <div
                            style={{
                                fontSize: 12,
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: 6,
                                opacity: 0.85,
                            }}
                        >
                            <span>Kart sayısı: {game.bot.squad.length}</span>
                            <span>Control score: {scores.botScore.toFixed(1)}</span>
                        </div>
                        {game.bot.squad.length > 0 && (
                            <div
                                style={{
                                    display: "flex",
                                    gap: 8,
                                    overflowX: "auto",
                                    paddingBottom: 4,
                                }}
                            >
                                {game.bot.squad.map((c) => (
                                    <div key={c.id} style={{ minWidth: 130 }}>
                                        <PlayerCardView player={c} />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* ORTA: Son tur özeti */}
                <section
                    style={{
                        marginBottom: 20,
                        display: "flex",
                        justifyContent: "center",
                    }}
                >
                    <div
                        style={{
                            ...cardBox,
                            width: "100%",
                            maxWidth: 520,
                        }}
                    >
                        <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
                            Son Tur Özeti
                        </div>
                        {game.lastOutcome ? (
                            <div style={{ fontSize: 13 }}>
                                <div style={{ marginBottom: 6 }}>
                                    <strong>{game.lastOutcome.card.name}</strong> için{" "}
                                    <strong>{game.lastOutcome.auctionType}</strong> auction
                                    oynandı.
                                </div>
                                <ul
                                    style={{
                                        paddingLeft: 18,
                                        margin: "4px 0 8px",
                                        lineHeight: 1.5,
                                    }}
                                >
                                    <li>Senin teklifin: {game.lastOutcome.humanBid}M</li>
                                    <li>AI teklifi: {game.lastOutcome.botBid}M</li>
                                    <li>
                                        Kazanan:{" "}
                                        {game.lastOutcome.winner === "HUMAN"
                                            ? "Sen"
                                            : game.lastOutcome.winner === "BOT"
                                                ? "AI"
                                                : "Kimse almadı"}
                                    </li>
                                    <li>Ödenen fiyat: {game.lastOutcome.pricePaid}M</li>
                                </ul>
                            </div>
                        ) : (
                            <div style={{ fontSize: 13, opacity: 0.85 }}>
                                Henüz tamamlanmış bir tur yok. İlk açık artırmayı oynadığında
                                buraya özet düşecek.
                            </div>
                        )}
                    </div>
                </section>

                {/* ALT: Current auction */}
                <section>
                    <div style={cardBox}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: 8,
                            }}
                        >
                            <div style={{ fontSize: 18, fontWeight: 600 }}>
                                Current Auction
                            </div>
                            <button
                                onClick={handleReset}
                                style={{
                                    fontSize: 12,
                                    borderRadius: 999,
                                    border: "1px solid #374151",
                                    padding: "4px 10px",
                                    background: "transparent",
                                    color: "#e5e7eb",
                                    cursor: "pointer",
                                }}
                            >
                                Reset Game
                            </button>
                        </div>

                        {currentCard && !computedGameOver ? (
                            <div
                                style={{
                                    display: "flex",
                                    gap: 16,
                                    flexWrap: "wrap",
                                    alignItems: "flex-start",
                                }}
                            >
                                <div style={{ flexShrink: 0 }}>
                                    <PlayerCardView player={currentCard} />
                                </div>
                                <div style={{ flex: 1, minWidth: 240 }}>
                                    <div style={{ marginBottom: 10 }}>
                                        <div
                                            style={{
                                                fontSize: 12,
                                                opacity: 0.7,
                                                marginBottom: 2,
                                            }}
                                        >
                                            Player #{game.index + 1} / {game.deck.length}
                                        </div>
                                        <div style={{ fontSize: 20, fontWeight: 700 }}>
                                            {currentCard.name}
                                        </div>
                                    </div>

                                    <div
                                        style={{
                                            marginBottom: 8,
                                            fontSize: 13,
                                            padding: 8,
                                            borderRadius: 10,
                                            background: "#020617",
                                            border: "1px solid #1e293b",
                                        }}
                                    >
                                        <div
                                            style={{
                                                fontWeight: 600,
                                                marginBottom: 4,
                                                fontSize: 13,
                                            }}
                                        >
                                            Auction type: {game.auctionType}
                                        </div>
                                        <div style={{ opacity: 0.9 }}>
                                            {auctionDescription(game.auctionType)}
                                        </div>
                                    </div>

                                    {game.auctionType === "DUTCH" && dutchState ? (
                                        <>
                                            <div
                                                style={{
                                                    marginBottom: 8,
                                                    fontSize: 13,
                                                }}
                                            >
                                                Şu anki fiyat:{" "}
                                                <strong>{dutchState.price}M</strong>
                                                <br />
                                                Botun hangi fiyatta almayı kabul edeceğini bilmiyorsun.
                                                İstersen bu fiyattan al, istersen fiyatı biraz daha
                                                düşürmeyi dene.
                                            </div>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: 8,
                                                    marginBottom: 4,
                                                    flexWrap: "wrap",
                                                }}
                                            >
                                                <button
                                                    onClick={handleDutchHumanAccept}
                                                    disabled={game.human.money < dutchState.price}
                                                    style={{
                                                        padding: "8px 14px",
                                                        borderRadius: 999,
                                                        border: "1px solid #22c55e",
                                                        background:
                                                            game.human.money < dutchState.price
                                                                ? "#111827"
                                                                : "#16a34a",
                                                        color: "#e5e7eb",
                                                        cursor:
                                                            game.human.money < dutchState.price
                                                                ? "not-allowed"
                                                                : "pointer",
                                                        fontSize: 13,
                                                        fontWeight: 500,
                                                    }}
                                                >
                                                    Bu fiyattan al (Ben)
                                                </button>
                                                <button
                                                    onClick={handleDutchNextStep}
                                                    style={{
                                                        padding: "8px 14px",
                                                        borderRadius: 999,
                                                        border: "1px solid #38bdf8",
                                                        background: "#0ea5e9",
                                                        color: "#e5e7eb",
                                                        cursor: "pointer",
                                                        fontSize: 13,
                                                        fontWeight: 500,
                                                    }}
                                                >
                                                    Fiyatı düşür (−{BID_STEP}M)
                                                </button>
                                            </div>
                                            <div
                                                style={{
                                                    fontSize: 12,
                                                    opacity: 0.8,
                                                }}
                                            >
                                                Not: Fiyat botun gizli eşiğinin altına düşerse, bot o
                                                anda kartı kapar.
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div
                                                style={{
                                                    marginBottom: 10,
                                                    fontSize: 13,
                                                }}
                                            >
                                                <div style={{ marginBottom: 4 }}>
                                                    Minimum bid: {MIN_BID}M, step: {BID_STEP}M. Şu anda
                                                    bütçen: <strong>{game.human.money}M</strong>.
                                                </div>
                                                <label>
                                                    Senin teklifin (M):
                                                    <input
                                                        type="number"
                                                        value={humanBidInput}
                                                        onChange={(e) =>
                                                            setHumanBidInput(e.target.value)
                                                        }
                                                        style={{
                                                            width: "100%",
                                                            marginTop: 4,
                                                            padding: "6px 8px",
                                                            borderRadius: 8,
                                                            border: "1px solid #4b5563",
                                                            background: "#020617",
                                                            color: "#e5e7eb",
                                                        }}
                                                        placeholder="ör: 15"
                                                        disabled={currentAuctionDisabled}
                                                    />
                                                </label>
                                            </div>

                                            <button
                                                onClick={handleSubmitBid}
                                                disabled={currentAuctionDisabled}
                                                style={{
                                                    padding: "8px 16px",
                                                    borderRadius: 999,
                                                    border: "1px solid #38bdf8",
                                                    background: currentAuctionDisabled
                                                        ? "#111827"
                                                        : "#0ea5e9",
                                                    color: "#e5e7eb",
                                                    cursor: currentAuctionDisabled
                                                        ? "not-allowed"
                                                        : "pointer",
                                                    fontSize: 14,
                                                    fontWeight: 500,
                                                }}
                                            >
                                                Teklifimi gönder
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div
                                style={{
                                    textAlign: "center",
                                    padding: "32px 0",
                                    fontSize: 14,
                                    opacity: 0.85,
                                }}
                            >
                                Oyun bitti. Reset Game ile yeni oyuna başlayabilirsin.
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
}
