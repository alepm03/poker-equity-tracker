import { useEffect, useMemo, useState } from "react";
import { getDecisionAdvice } from "./advisor";
import {
  cardKey,
  createDeck,
  isRedSuit,
  parseCardKey,
  phaseLabel,
  rankLabel,
  suitSymbol,
} from "./cards";
import { simulateEquity } from "./equity";
import { bestHand } from "./evaluator";
import {
  computeHeroContribution,
  computePot,
  computePotBeforeStreet,
  createEmptyHand,
  createPlayers,
  getActivePlayersBeforeStreet,
  getCurrentActivePlayerCount,
  getRemainingPlayers,
  hasHandProgress,
  isStreetComplete,
  playerLabel,
  STREET_ORDER,
  type HandRecord,
  type PlayerAction,
  type PlayerId,
} from "./match";
import type { Card, EquityResult } from "./types";

type Page = "equity" | "coach";
type SlotKey =
  | "hero1"
  | "hero2"
  | "flop1"
  | "flop2"
  | "flop3"
  | "turn"
  | "river";

const SLOT_LABELS: Record<SlotKey, string> = {
  hero1: "Mano 1",
  hero2: "Mano 2",
  flop1: "Flop 1",
  flop2: "Flop 2",
  flop3: "Flop 3",
  turn: "Turn",
  river: "River",
};

const ITERATION_PRESETS = {
  rapido: 5000,
  normal: 20000,
  preciso: 100000,
} as const;

const deck = createDeck();

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function EmptyCard(props: { size: "hand" | "board" | "picker" }) {
  return (
    <div className={`poker-card empty ${props.size}`}>
      <span className="empty-text">Sin carta</span>
    </div>
  );
}

function CardFace(props: { card: Card; size: "hand" | "board" | "picker" }) {
  const { card, size } = props;
  const red = isRedSuit(card.suit);

  return (
    <div className={`poker-card ${red ? "red" : "black"} ${size}`}>
      <span className="card-corner">
        {rankLabel(card.rank)}
        {suitSymbol(card.suit)}
      </span>
      <span className="card-center">{suitSymbol(card.suit)}</span>
      <span className="card-corner bottom">
        {rankLabel(card.rank)}
        {suitSymbol(card.suit)}
      </span>
    </div>
  );
}

function SlotPicker(props: {
  slotKey: SlotKey;
  label: string;
  value: string;
  usedKeys: Set<string>;
  size: "hand" | "board";
  onOpen: (slot: SlotKey) => void;
  onClear: (slot: SlotKey) => void;
}) {
  const { slotKey, label, value, usedKeys, size, onOpen, onClear } = props;
  const card = parseCardKey(value);

  return (
    <div className="slot-panel">
      <div className="slot-head">
        <span>{label}</span>
        {value ? (
          <button className="mini-button" type="button" onClick={() => onClear(slotKey)}>
            Limpiar
          </button>
        ) : null}
      </div>
      <button className={`slot-button ${size}`} type="button" onClick={() => onOpen(slotKey)}>
        {card ? <CardFace card={card} size={size} /> : <EmptyCard size={size} />}
      </button>
      <small>{value ? "Carta fijada" : `Pulsa para elegir. ${usedKeys.size}/7 usadas.`}</small>
    </div>
  );
}

function CardPickerModal(props: {
  activeSlot: SlotKey | null;
  selectedValue: string;
  usedKeys: Set<string>;
  onClose: () => void;
  onChoose: (slot: SlotKey, value: string) => void;
}) {
  const { activeSlot, selectedValue, usedKeys, onClose, onChoose } = props;

  if (!activeSlot) {
    return null;
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-shell">
        <div className="modal-head">
          <div>
            <p className="section-kicker">Selector de carta</p>
            <h3>{SLOT_LABELS[activeSlot]}</h3>
          </div>
          <button className="mini-button" type="button" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div className="palette-grid">
          {deck.map((card) => {
            const value = cardKey(card);
            const disabled = value !== selectedValue && usedKeys.has(value);
            return (
              <button
                key={value}
                className={`palette-card ${disabled ? "disabled" : ""}`}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChoose(activeSlot, value);
                  onClose();
                }}
              >
                <CardFace card={card} size="picker" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PageTabs(props: { page: Page; onChange: (page: Page) => void }) {
  return (
    <nav className="page-tabs">
      <button
        type="button"
        className={props.page === "equity" ? "active" : ""}
        onClick={() => props.onChange("equity")}
      >
        Probabilidades
      </button>
      <button
        type="button"
        className={props.page === "coach" ? "active" : ""}
        onClick={() => props.onChange("coach")}
      >
        Partida y consejo
      </button>
    </nav>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("equity");
  const [slots, setSlots] = useState<Record<SlotKey, string>>({
    hero1: "",
    hero2: "",
    flop1: "",
    flop2: "",
    flop3: "",
    turn: "",
    river: "",
  });
  const [activeSlot, setActiveSlot] = useState<SlotKey | null>(null);
  const [tablePlayers, setTablePlayers] = useState(2);
  const [precision, setPrecision] = useState<keyof typeof ITERATION_PRESETS>("normal");
  const [equity, setEquity] = useState<EquityResult | null>(null);
  const [status, setStatus] = useState("Selecciona tus dos cartas para comenzar.");
  const [startingBankroll, setStartingBankroll] = useState(800);
  const [matchStarted, setMatchStarted] = useState(false);
  const [handNumber, setHandNumber] = useState(1);
  const [history, setHistory] = useState<HandRecord[]>([]);
  const [streets, setStreets] = useState(() => createEmptyHand(createPlayers(2)));
  const [winnerId, setWinnerId] = useState<PlayerId | "">("");
  const [visibleStreetIndex, setVisibleStreetIndex] = useState(0);

  const players = useMemo(() => createPlayers(tablePlayers), [tablePlayers]);
  const handInProgress = useMemo(() => hasHandProgress(streets), [streets]);
  const bankroll = useMemo(
    () => startingBankroll + history.reduce((total, hand) => total + hand.net, 0),
    [history, startingBankroll],
  );
  const activePlayersCount = useMemo(
    () => (matchStarted ? getCurrentActivePlayerCount(streets) : tablePlayers),
    [matchStarted, streets, tablePlayers],
  );
  const selectedKeys = useMemo(
    () => new Set(Object.values(slots).filter(Boolean)),
    [slots],
  );
  const holeCards = useMemo(
    () => [slots.hero1, slots.hero2].map(parseCardKey).filter(Boolean) as Card[],
    [slots.hero1, slots.hero2],
  );
  const communityCards = useMemo(
    () =>
      [slots.flop1, slots.flop2, slots.flop3, slots.turn, slots.river]
        .map(parseCardKey)
        .filter(Boolean) as Card[],
    [slots.flop1, slots.flop2, slots.flop3, slots.turn, slots.river],
  );
  const currentHand = useMemo(() => {
    if (holeCards.length !== 2 || holeCards.length + communityCards.length < 5) {
      return null;
    }
    return bestHand([...holeCards, ...communityCards]);
  }, [communityCards, holeCards]);

  useEffect(() => {
    if (holeCards.length !== 2) {
      setEquity(null);
      setStatus("Selecciona exactamente tus 2 cartas iniciales.");
      return;
    }
    if (communityCards.length === 1 || communityCards.length === 2) {
      setEquity(null);
      setStatus("El flop debe tener 3 cartas antes de continuar.");
      return;
    }

    const iterations = ITERATION_PRESETS[precision];
    setStatus("Calculando equity...");
    const timer = window.setTimeout(() => {
      try {
        const result = simulateEquity(
          holeCards,
          communityCards,
          Math.max(activePlayersCount, 2),
          iterations,
        );
        setEquity(result);
        setStatus("Equity actualizada.");
      } catch (error) {
        setEquity(null);
        setStatus(error instanceof Error ? error.message : "No se pudo calcular la equity.");
      }
    }, 25);

    return () => window.clearTimeout(timer);
  }, [activePlayersCount, communityCards, holeCards, precision]);

  useEffect(() => {
    if (!matchStarted || handInProgress) {
      return;
    }
    setStreets(createEmptyHand(players));
    setWinnerId("");
    setVisibleStreetIndex(0);
  }, [handInProgress, matchStarted, players]);

  const phase = phaseLabel(communityCards.length);
  const currentStreetIndex = useMemo(() => {
    const index = streets.findIndex((_, streetIndex) => !isStreetComplete(streets, streetIndex));
    return index === -1 ? streets.length - 1 : index;
  }, [streets]);

  useEffect(() => {
    setVisibleStreetIndex((current) => Math.max(current, currentStreetIndex));
  }, [currentStreetIndex]);

  const currentStreet = streets[currentStreetIndex];
  const displayedStreet = streets[visibleStreetIndex];
  const displayedActivePlayers = useMemo(
    () => getActivePlayersBeforeStreet(streets, visibleStreetIndex),
    [streets, visibleStreetIndex],
  );
  const activeOnCurrentStreet = useMemo(
    () => getActivePlayersBeforeStreet(streets, currentStreetIndex),
    [currentStreetIndex, streets],
  );
  const currentPot = useMemo(() => computePot(streets), [streets]);
  const currentHeroContribution = useMemo(() => computeHeroContribution(streets), [streets]);
  const advicePot = useMemo(() => {
    const opponentsCalling = activeOnCurrentStreet.filter(
      (player) => player !== "hero" && currentStreet.actions[player] === "call",
    ).length;
    return (
      computePotBeforeStreet(streets, currentStreetIndex) +
      opponentsCalling * currentStreet.callAmount
    );
  }, [activeOnCurrentStreet, currentStreet, currentStreetIndex, streets]);
  const advice = useMemo(
    () =>
      getDecisionAdvice({
        equity,
        stack: bankroll,
        potSize: advicePot,
        callAmount: currentStreet.callAmount,
        communityCount: communityCards.length,
        holeCards,
      }),
    [advicePot, bankroll, communityCards.length, currentStreet.callAmount, equity, holeCards],
  );
  const remainingPlayers = useMemo(() => getRemainingPlayers(streets), [streets]);
  const allStreetsComplete = streets.every((_, streetIndex) =>
    isStreetComplete(streets, streetIndex),
  );

  function startMatch() {
    const safePlayers = Math.max(tablePlayers, 2);
    setTablePlayers(safePlayers);
    setHistory([]);
    setHandNumber(1);
    setStreets(createEmptyHand(createPlayers(safePlayers)));
    setWinnerId("");
    setVisibleStreetIndex(0);
    setMatchStarted(true);
    setPage("coach");
  }

  function handlePlayersChange(nextPlayers: number) {
    const safePlayers = Math.max(2, Math.min(10, nextPlayers || 2));
    setTablePlayers(safePlayers);
    if (matchStarted && !handInProgress) {
      setStreets(createEmptyHand(createPlayers(safePlayers)));
      setWinnerId("");
      setVisibleStreetIndex(0);
    }
  }

  function updateStreetCall(streetIndex: number, callAmount: number) {
    setStreets((current) =>
      current.map((street, index) =>
        index === streetIndex ? { ...street, callAmount: Math.max(callAmount, 0) } : street,
      ),
    );
  }

  function setAction(streetIndex: number, player: PlayerId, action: PlayerAction) {
    setStreets((current) =>
      current.map((street, index) =>
        index === streetIndex
          ? {
              ...street,
              actions: {
                ...street.actions,
                [player]: action,
              },
            }
          : street,
      ),
    );
  }

  function settleCurrentHand() {
    if (!winnerId) {
      return;
    }

    const pot = computePot(streets);
    const heroContribution = computeHeroContribution(streets);
    const net = winnerId === "hero" ? pot - heroContribution : -heroContribution;
    const bankrollAfterHand = bankroll + net;

    setHistory((current) => [
      ...current,
      { handNumber, winnerId, pot, heroContribution, net, bankrollAfterHand },
    ]);
    setHandNumber((current) => current + 1);
    setStreets(createEmptyHand(createPlayers(tablePlayers)));
    setWinnerId("");
    setVisibleStreetIndex(0);
  }

  function clearCards() {
    setSlots({
      hero1: "",
      hero2: "",
      flop1: "",
      flop2: "",
      flop3: "",
      turn: "",
      river: "",
    });
    setActiveSlot(null);
    setEquity(null);
    setStatus("Mano limpiada.");
  }

  const canGoNextStreet =
    visibleStreetIndex < streets.length - 1 && isStreetComplete(streets, visibleStreetIndex);
  const canGoPrevStreet = visibleStreetIndex > 0;

  return (
    <main className="app-shell">
      <section className="hero-shell">
        <div className="hero-copy">
          <p className="eyebrow">Texas Hold'em personal tracker</p>
          <h1>Poker Equity Tracker</h1>
          <p className="lede">
            Separa el analisis de equity del seguimiento de partida para decidir mejor y
            entender como evoluciona tu banca mano a mano.
          </p>
          <PageTabs page={page} onChange={setPage} />
        </div>
        <div className="hero-metrics">
          <div className="hero-chip">
            <span>Fase</span>
            <strong>{phase}</strong>
          </div>
          <div className="hero-chip">
            <span>Mano actual</span>
            <strong>{currentHand?.label ?? "Pendiente"}</strong>
          </div>
          <div className="hero-chip wide-chip">
            <span>Estado</span>
            <strong>{status}</strong>
          </div>
        </div>
      </section>
      {page === "equity" ? (
        <section className="workspace">
          <aside className="sidebar">
            <div className="panel">
              <h2>Configuracion</h2>
              <div className="stack">
                <label className="field">
                  <span>Jugadores en la mano</span>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={Math.max(activePlayersCount, 2)}
                    onChange={(event) => handlePlayersChange(Number(event.target.value))}
                    disabled={matchStarted && handInProgress}
                  />
                </label>
                <label className="field">
                  <span>Precision</span>
                  <select
                    value={precision}
                    onChange={(event) =>
                      setPrecision(event.target.value as keyof typeof ITERATION_PRESETS)
                    }
                  >
                    <option value="rapido">Rapido (5.000)</option>
                    <option value="normal">Normal (20.000)</option>
                    <option value="preciso">Preciso (100.000)</option>
                  </select>
                </label>
                {matchStarted ? (
                  <div className="note-box">
                    Puedes cambiar el numero de jugadores entre manos. Durante una mano activa
                    queda bloqueado para no romper el seguimiento.
                  </div>
                ) : null}
                <button className="reset-button" type="button" onClick={clearCards}>
                  Limpiar mano
                </button>
              </div>
            </div>

            <div className="panel">
              <h2>Probabilidades</h2>
              <div className="sidebar-stats">
                <div className="stat-card">
                  <span>Victoria</span>
                  <strong>{equity ? formatPercent(equity.win) : "--"}</strong>
                </div>
                <div className="stat-card">
                  <span>Empate</span>
                  <strong>{equity ? formatPercent(equity.tie) : "--"}</strong>
                </div>
                <div className="stat-card">
                  <span>Derrota</span>
                  <strong>{equity ? formatPercent(equity.loss) : "--"}</strong>
                </div>
                <div className="stat-card">
                  <span>Metodo</span>
                  <strong>
                    {equity
                      ? equity.method === "exact-river"
                        ? "Exacto"
                        : "Monte Carlo"
                      : "--"}
                  </strong>
                </div>
              </div>
            </div>
          </aside>

          <div className="content">
            <section className="panel">
              <div className="section-head">
                <div>
                  <p className="section-kicker">Paso 1</p>
                  <h2>Seleccion de cartas</h2>
                </div>
                <p className="section-copy">
                  Pulsa cada hueco para abrir el selector emergente y escoger la carta.
                </p>
              </div>

              <div className="slot-groups">
                <div className="slot-group">
                  <h3>Tu mano</h3>
                  <div className="slot-grid two">
                    <SlotPicker
                      slotKey="hero1"
                      label={SLOT_LABELS.hero1}
                      value={slots.hero1}
                      usedKeys={selectedKeys}
                      size="hand"
                      onOpen={setActiveSlot}
                      onClear={(slot) => setSlots((current) => ({ ...current, [slot]: "" }))}
                    />
                    <SlotPicker
                      slotKey="hero2"
                      label={SLOT_LABELS.hero2}
                      value={slots.hero2}
                      usedKeys={selectedKeys}
                      size="hand"
                      onOpen={setActiveSlot}
                      onClear={(slot) => setSlots((current) => ({ ...current, [slot]: "" }))}
                    />
                  </div>
                </div>

                <div className="slot-group">
                  <h3>Mesa</h3>
                  <div className="slot-grid five">
                    {(Object.keys(SLOT_LABELS) as SlotKey[])
                      .filter((slotKey) => slotKey !== "hero1" && slotKey !== "hero2")
                      .map((slotKey) => (
                        <SlotPicker
                          key={slotKey}
                          slotKey={slotKey}
                          label={SLOT_LABELS[slotKey]}
                          value={slots[slotKey]}
                          usedKeys={selectedKeys}
                          size="board"
                          onOpen={setActiveSlot}
                          onClear={(slot) =>
                            setSlots((current) => ({ ...current, [slot]: "" }))
                          }
                        />
                      ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="section-head">
                <div>
                  <p className="section-kicker">Paso 2</p>
                  <h2>Probabilidades</h2>
                </div>
                <p className="section-copy">
                  Estos porcentajes estiman como acabarias frente a rivales con cartas
                  desconocidas.
                </p>
              </div>
              <div className="results-grid">
                <div className="result-box">
                  <span>Victoria</span>
                  <strong>{equity ? formatPercent(equity.win) : "--"}</strong>
                </div>
                <div className="result-box">
                  <span>Empate</span>
                  <strong>{equity ? formatPercent(equity.tie) : "--"}</strong>
                </div>
                <div className="result-box">
                  <span>Derrota</span>
                  <strong>{equity ? formatPercent(equity.loss) : "--"}</strong>
                </div>
                <div className="result-box">
                  <span>Iteraciones</span>
                  <strong>{equity ? equity.iterations.toLocaleString("es-ES") : "--"}</strong>
                </div>
              </div>
            </section>
          </div>
        </section>
      ) : (
        <section className="workspace">
          <aside className="sidebar">
            <div className="panel">
              <h2>Partida</h2>
              <div className="stack">
                <label className="field">
                  <span>Bankroll inicial</span>
                  <input
                    type="number"
                    min={1}
                    value={startingBankroll}
                    onChange={(event) => setStartingBankroll(Number(event.target.value))}
                    disabled={matchStarted}
                  />
                </label>
                <label className="field">
                  <span>Jugadores totales</span>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={tablePlayers}
                    onChange={(event) => handlePlayersChange(Number(event.target.value))}
                    disabled={matchStarted && handInProgress}
                  />
                </label>
                {!matchStarted ? (
                  <button className="reset-button" type="button" onClick={startMatch}>
                    Iniciar partida
                  </button>
                ) : (
                  <>
                    <div className="stat-card">
                      <span>Mano actual</span>
                      <strong>#{handNumber}</strong>
                    </div>
                    <div className="stat-card">
                      <span>Bankroll actual</span>
                      <strong>{bankroll.toLocaleString("es-ES")}</strong>
                    </div>
                    <div className="stat-card">
                      <span>Bote de la mano</span>
                      <strong>{currentPot.toLocaleString("es-ES")}</strong>
                    </div>
                    <div className="stat-card">
                      <span>Tu inversion</span>
                      <strong>{currentHeroContribution.toLocaleString("es-ES")}</strong>
                    </div>
                    <div className="note-box">
                      Puedes cambiar jugadores cuando cierres la mano. Si ajustas la mesa antes
                      de empezar la siguiente, se prepara con ese nuevo numero.
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="panel">
              <h2>Consejo actual</h2>
              <div className={`advice-box ${advice?.action ?? "neutral"}`}>
                <span>Decision</span>
                <strong>
                  {equity ? advice?.title ?? "Completa la calle actual" : "Carga la equity"}
                </strong>
                <p>
                  {equity
                    ? advice?.summary ??
                      "Introduce el call y marca las acciones de los jugadores activos."
                    : "Ve antes a la pagina de probabilidades y define tu mano actual para que el consejo use tu equity real."}
                </p>
              </div>
              <div className="sidebar-stats">
                <div className="stat-card">
                  <span>Equity efectiva</span>
                  <strong>{advice ? formatPercent(advice.effectiveEquity) : "--"}</strong>
                </div>
                <div className="stat-card">
                  <span>Pot odds</span>
                  <strong>{advice ? formatPercent(advice.potOdds) : "--"}</strong>
                </div>
                <div className="stat-card">
                  <span>Equidad minima</span>
                  <strong>{advice ? formatPercent(advice.requiredEquity) : "--"}</strong>
                </div>
                <div className="stat-card">
                  <span>Riesgo stack</span>
                  <strong>{advice ? formatPercent(advice.stackRisk) : "--"}</strong>
                </div>
              </div>
            </div>
          </aside>

          <div className="content">
            <section className="panel">
              <div className="section-head">
                <div>
                  <p className="section-kicker">Ronda actual</p>
                  <h2>Seguimiento de la mano</h2>
                </div>
                <p className="section-copy">
                  Las calles avanzan de una en una. Completa la actual y pasa a la siguiente.
                </p>
              </div>

              <div className="street-nav">
                {STREET_ORDER.map((street, index) => (
                  <button
                    key={street}
                    type="button"
                    className={index === visibleStreetIndex ? "active" : ""}
                    onClick={() => setVisibleStreetIndex(index)}
                    disabled={index > currentStreetIndex}
                  >
                    {street}
                  </button>
                ))}
              </div>

              <article className="street-card">
                <div className="street-head">
                  <div>
                    <p className="section-kicker">{displayedStreet.name}</p>
                    <h3>{displayedStreet.name.toUpperCase()}</h3>
                  </div>
                  <label className="field inline">
                    <span>Call</span>
                    <input
                      type="number"
                      min={0}
                      value={displayedStreet.callAmount}
                      onChange={(event) =>
                        updateStreetCall(visibleStreetIndex, Number(event.target.value))
                      }
                      disabled={visibleStreetIndex > currentStreetIndex}
                    />
                  </label>
                </div>

                <div className="player-actions">
                  {players.map((player) => {
                    const active = displayedActivePlayers.includes(player);
                    const action = displayedStreet.actions[player];

                    return (
                      <div key={player} className={`player-row ${active ? "" : "out"}`}>
                        <span>{playerLabel(player)}</span>
                        {active ? (
                          <div className="action-buttons">
                            <button
                              type="button"
                              className={action === "call" ? "active-call" : ""}
                              onClick={() => setAction(visibleStreetIndex, player, "call")}
                              disabled={visibleStreetIndex > currentStreetIndex}
                            >
                              Call
                            </button>
                            <button
                              type="button"
                              className={action === "fold" ? "active-fold" : ""}
                              onClick={() => setAction(visibleStreetIndex, player, "fold")}
                              disabled={visibleStreetIndex > currentStreetIndex}
                            >
                              Fold
                            </button>
                          </div>
                        ) : (
                          <strong>Fuera</strong>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="street-footer">
                  <button
                    className="mini-button"
                    type="button"
                    onClick={() => setVisibleStreetIndex((current) => Math.max(current - 1, 0))}
                    disabled={!canGoPrevStreet}
                  >
                    Calle anterior
                  </button>
                  <button
                    className="reset-button"
                    type="button"
                    onClick={() =>
                      setVisibleStreetIndex((current) => Math.min(current + 1, streets.length - 1))
                    }
                    disabled={!canGoNextStreet}
                  >
                    Siguiente calle
                  </button>
                </div>
              </article>
            </section>

            <section className="panel">
              <div className="section-head">
                <div>
                  <p className="section-kicker">Cierre de mano</p>
                  <h2>Asignar bote y abrir la siguiente</h2>
                </div>
                <p className="section-copy">
                  Al completar las cuatro calles, elige entre los que siguen vivos quien
                  se lleva el bote final.
                </p>
              </div>

              <div className="settlement-grid">
                <label className="field">
                  <span>Ganador de la mano</span>
                  <select
                    value={winnerId}
                    onChange={(event) => setWinnerId(event.target.value as PlayerId)}
                    disabled={!allStreetsComplete}
                  >
                    <option value="">Selecciona ganador</option>
                    {remainingPlayers.map((player) => (
                      <option key={player} value={player}>
                        {playerLabel(player)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="stat-card">
                  <span>Jugadores vivos</span>
                  <strong>{remainingPlayers.map(playerLabel).join(", ") || "--"}</strong>
                </div>

                <button
                  className="reset-button"
                  type="button"
                  onClick={settleCurrentHand}
                  disabled={!allStreetsComplete || !winnerId}
                >
                  Cerrar mano y abrir la siguiente
                </button>
              </div>
            </section>

            <section className="panel">
              <div className="section-head">
                <div>
                  <p className="section-kicker">Historial</p>
                  <h2>Evolucion de banca</h2>
                </div>
                <p className="section-copy">
                  Cada mano cerrada guarda bote, inversion y bankroll acumulado.
                </p>
              </div>

              {history.length === 0 ? (
                <div className="note-box">Aun no has cerrado ninguna mano.</div>
              ) : (
                <div className="history-table">
                  <div className="history-head">
                    <span>Mano</span>
                    <span>Ganador</span>
                    <span>Bote</span>
                    <span>Tu inversion</span>
                    <span>Neto</span>
                    <span>Bankroll</span>
                  </div>
                  {history.map((hand) => (
                    <div key={hand.handNumber} className="history-row">
                      <span>#{hand.handNumber}</span>
                      <span>{playerLabel(hand.winnerId)}</span>
                      <span>{hand.pot}</span>
                      <span>{hand.heroContribution}</span>
                      <span className={hand.net >= 0 ? "positive" : "negative"}>{hand.net}</span>
                      <span>{hand.bankrollAfterHand}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </section>
      )}
      <CardPickerModal
        activeSlot={activeSlot}
        selectedValue={activeSlot ? slots[activeSlot] : ""}
        usedKeys={selectedKeys}
        onClose={() => setActiveSlot(null)}
        onChoose={(slot, value) =>
          setSlots((current) => ({
            ...current,
            [slot]: current[slot] === value ? "" : value,
          }))
        }
      />
    </main>
  );
}
