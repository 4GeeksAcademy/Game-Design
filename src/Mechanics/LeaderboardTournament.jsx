import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { roster } from "./Main Page/CharacterSelection.jsx";
import { getUnlockedCharacters, addCoins, unlockCharacter } from "./Currency.js";
import { unlockAchievement } from "./Main Page/Achievements.js";
import { getCharacterImage } from "./SkinManager.js";
import { createWatchBattle, nextWatchAction } from "./WatchBattle.js";
import {
  LEADERBOARD_PHASES,
  LEADERBOARD_TOURNAMENT_REWARDS,
  LEADERBOARD_CHALLENGE_BONUS,
  awardLeaderboardChallengeBonus,
  rollLeaderboardChallenge,
  getLeaderboardChallengeWinner,
  applyLeaderboardMatch,
  createLeaderboardPairings,
  createLeaderboardTournament,
  getLeaderboardEliminationCount,
  getLeaderboardPhase,
  getLeaderboardStandings,
  loadLeaderboardTournament,
  saveLeaderboardTournament,
} from "./LeaderboardTournamentEngine.js";
import "./LeaderboardTournament.css";

const fighterFor = (id) => roster.find((fighter) => fighter.id === id);
const displayName = (fighter) => fighter?.data?.name || fighter?.name || fighter?.id || "Unknown";
const imageFor = (fighter) => fighter ? getCharacterImage(fighter.id, fighter.image) : "";

const getChallengeEmoji = (challenge) => {
  const title = String(challenge?.title || "").toLowerCase();
  const metric = String(challenge?.metric || "").toLowerCase();
  if (/damage|devastat|destruct|power|heavy/.test(title) || metric === "damage") return "💥";
  if (/hit|strike|combo|attack|speed/.test(title) || metric === "hits") return "⚔️";
  if (/win|victor|champion|duel/.test(title) || metric === "wins") return "🏆";
  if (/surviv|defen|guard|block|endure/.test(title)) return "🛡️";
  if (/heal|support|recover/.test(title)) return "💚";
  if (/poison|toxic/.test(title)) return "☠️";
  if (/agil|evade|dodge/.test(title)) return "💨";
  return "✨";
};

function simulateCpuMatch(one, two, roundLimit) {
  const makeBot = (fighter) => {
    const source = fighterFor(fighter.id);
    return { ...(source?.data || {}), image: imageFor(source), rosterId: fighter.id };
  };
  const battle = createWatchBattle(
    makeBot(one),
    makeBot(two),
    one.difficulty === "PLAYER" ? "Normal" : one.difficulty,
    two.difficulty === "PLAYER" ? "Normal" : two.difficulty,
    roundLimit,
    true,
  );
  let safety = 0;
  while (!battle.finished && safety < 3000) {
    nextWatchAction(battle);
    safety += 1;
  }
  const [first, second] = battle.fighters;
  const winner = battle.winner === first.name ? one : battle.winner === second.name ? two : null;
  return {
    draw: !winner,
    winnerId: winner?.id,
    damageOne: Math.max(0, Number(makeBot(one).health) - first.health),
    damageTwo: Math.max(0, Number(makeBot(two).health) - second.health),
    hitsOne: battle.log.filter((entry) => entry.attackerId === "botOne" && entry.damage > 0).length,
    hitsTwo: battle.log.filter((entry) => entry.attackerId === "botTwo" && entry.damage > 0).length,
  };
}

function FighterCard({ fighter, selected, onClick }) {
  const source = fighterFor(fighter.id);
  return (
    <button type="button" className={`wcl-fighter-choice ${selected ? "is-selected" : ""}`} onClick={onClick}>
      <img src={imageFor(source)} alt="" />
      <strong>{displayName(source)}</strong>
      <span>{selected ? "SELECTED FIGHTER" : "CHOOSE FIGHTER"}</span>
    </button>
  );
}

export default function LeaderboardTournament() {
  const navigate = useNavigate();
  const location = useLocation();
  const [savedTournament] = useState(() => loadLeaderboardTournament());
  // When returning from a battle, hydrate the saved pending match immediately so
  // its result can be committed before the resume prompt can offer it again.
  const [tournament, setTournament] = useState(() =>
    location.state?.leaderboardTournamentResult || location.state?.leaderboardTournamentReturn
      ? loadLeaderboardTournament()
      : null,
  );
  const [showResumePrompt, setShowResumePrompt] = useState(() =>
    Boolean(loadLeaderboardTournament()) &&
    !location.state?.leaderboardTournamentResult &&
    !location.state?.leaderboardTournamentReturn,
  );
  const [unlockedIds, setUnlockedIds] = useState(() => getUnlockedCharacters());
  const [selectedPlayerId, setSelectedPlayerId] = useState(() => getUnlockedCharacters().find((id) => id !== "yoruichi") || "");
  const [message, setMessage] = useState("");
  const [showStandings, setShowStandings] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [showTournamentIntro, setShowTournamentIntro] = useState(false);
  const [showChallengeReveal, setShowChallengeReveal] = useState(false);
  const [opponentIntro, setOpponentIntro] = useState(null);
  const [rankMovementReveal, setRankMovementReveal] = useState(null);
  const [challengeResultReveal, setChallengeResultReveal] = useState(null);
  const [specialPhaseReveal, setSpecialPhaseReveal] = useState(null);
  const [eliminationReveal, setEliminationReveal] = useState(null);
  const [nextPhaseReveal, setNextPhaseReveal] = useState(null);
  const [finalResultsReveal, setFinalResultsReveal] = useState(null);
  const [showCoinRewardReveal, setShowCoinRewardReveal] = useState(false);
  const [showYoruichiInvite, setShowYoruichiInvite] = useState(false);
  const [showYoruichiDialogue, setShowYoruichiDialogue] = useState(false);
  const finalRevealStartedRef = useRef(false);
  const finalRevealCompletedRef = useRef(false);
  const processedResultIdsRef = useRef(new Set());
  const playNextMatchLockRef = useRef(false);
  const [cinematicExiting, setCinematicExiting] = useState(false);
  const fadeCinematic = (setter, nextValue = null, afterExit = null) => {
    if (cinematicExiting) return;
    setCinematicExiting(true);
    window.setTimeout(() => { setter(nextValue); setCinematicExiting(false); if (afterExit) afterExit(); }, 420);
  };

  const unlocked = useMemo(() => new Set(unlockedIds), [unlockedIds]);
  // The player must own their selected fighter, but CPU entrants are drawn
  // from the complete character roster (including Festival fighters).
  // Yoruichi is always reserved for the post-tournament secret challenge.
  const tournamentRoster = useMemo(
    () => roster.filter((fighter) => fighter.id !== "yoruichi" && !fighter.isSecretUnlock),
    [],
  );
  const selectableFighters = tournamentRoster.filter((fighter) => unlocked.has(fighter.id));
  const standings = useMemo(
    () => tournament ? getLeaderboardStandings(tournament.participants) : [],
    [tournament],
  );
  const phase = tournament ? getLeaderboardPhase(tournament) : LEADERBOARD_PHASES[0];
  const activeCount = tournament?.participants.filter((fighter) => !fighter.eliminated).length || 0;
  const player = tournament?.participants.find((fighter) => fighter.isPlayer);
  const isFinished = tournament?.status === "complete";
  // The danger zone always tracks the lowest-ranked active contenders,
  // using the exact number scheduled to be eliminated in the current phase.
  const dangerZoneCount = tournament && !isFinished
    ? Math.min(getLeaderboardEliminationCount(tournament), activeCount)
    : 0;
  const dangerZoneIds = new Set(
    dangerZoneCount > 0
      ? standings.filter((fighter) => !fighter.eliminated).slice(-dangerZoneCount).map((fighter) => fighter.id)
      : [],
  );
  const challengeStandings = useMemo(() => {
    if (!tournament) return [];
    const metric = tournament.phaseChallenge?.metric || "damage";
    return [...tournament.participants].filter((fighter) => fighter.eliminated !== true).sort((a, b) =>
      (Number(b.phaseStats?.[metric]) || 0) - (Number(a.phaseStats?.[metric]) || 0) ||
      (Number(b.points) || 0) - (Number(a.points) || 0) || a.seed - b.seed
    );
  }, [tournament]);
  const playerChallengeRank = player ? challengeStandings.findIndex((fighter) => fighter.id === player.id) + 1 : 0;
  const selectedProfile = tournament?.participants.find((fighter) => fighter.id === selectedProfileId) || null;
  const selectedProfileRank = selectedProfile ? standings.findIndex((fighter) => fighter.id === selectedProfile.id) + 1 : 0;
  const selectedProfileChallengeRank = selectedProfile ? challengeStandings.findIndex((fighter) => fighter.id === selectedProfile.id) + 1 : 0;
  const challengeMetric = tournament?.phaseChallenge?.metric || "damage";
  const challengeMetricLabel = challengeMetric === "damage" ? "DMG" : challengeMetric === "hits" ? "HITS" : "WINS";
  const challengeMetricValue = (fighter) => Number(fighter.phaseStats?.[challengeMetric]) || 0;
  const selectedProfileChallenges = selectedProfile
    ? (tournament?.challengeHistory || []).filter((entry) => entry.winnerId === selectedProfile.id)
    : [];

  useEffect(() => {
    // Never erase a saved league just because the resume screen is being shown.
    if (tournament) saveLeaderboardTournament(tournament);
  }, [tournament]);

  useEffect(() => {
    if (!isFinished || challengeResultReveal || eliminationReveal || specialPhaseReveal || finalRevealStartedRef.current) return;
    finalRevealStartedRef.current = true;
    const lowerPlacements = standings.slice(3).reverse();
    const podium = [standings[2], standings[1], standings[0]].filter(Boolean);
    setFinalResultsReveal({ lowerPlacements, podium, stage: 0 });
  }, [isFinished, standings, challengeResultReveal, eliminationReveal, specialPhaseReveal]);

  useEffect(() => {
    if (!challengeResultReveal) return undefined;
    const hasPlacementSequence = Boolean(challengeResultReveal.revealPlacements);
    const isFinalLeaderboard = hasPlacementSequence && challengeResultReveal.stage >= 3;
    const revealDuration = !hasPlacementSequence ? 2800 : isFinalLeaderboard ? 3400 : 2050;
    const timer = window.setTimeout(() => {
      if (!hasPlacementSequence || isFinalLeaderboard) fadeCinematic(setChallengeResultReveal);
      else fadeCinematic(setChallengeResultReveal, (current) => current ? { ...current, stage: current.stage + 1 } : current);
    }, revealDuration);
    return () => window.clearTimeout(timer);
  }, [challengeResultReveal]);

  useEffect(() => {
    if (!finalResultsReveal) return undefined;
    const isLastReveal = finalResultsReveal.stage >= 3;
    const timer = window.setTimeout(() => {
      if (isLastReveal) fadeCinematic(setFinalResultsReveal, null, () => { finalRevealCompletedRef.current = true; });
      else fadeCinematic(setFinalResultsReveal, (current) => current ? { ...current, stage: current.stage + 1 } : current);
    }, finalResultsReveal.stage === 0 ? 1800 : 2100);
    return () => window.clearTimeout(timer);
  }, [finalResultsReveal]);

  useEffect(() => {
    const refreshUnlocks = () => setUnlockedIds(getUnlockedCharacters());
    window.addEventListener("unlocksUpdated", refreshUnlocks);
    return () => window.removeEventListener("unlocksUpdated", refreshUnlocks);
  }, []);

  useEffect(() => {
    const secretResult = location.state?.leaderboardYoruichiResult;
    if (secretResult) {
      if (secretResult.won) {
        unlockCharacter("yoruichi");
        unlockAchievement("yoruichi-conqueror");
        setUnlockedIds(getUnlockedCharacters());
        setMessage("Yoruichi has joined your roster! Secret achievement unlocked.");
      } else {
        setMessage("Yoruichi defeated you. The secret challenge remains available.");
      }
      navigate(location.pathname, { replace: true, state: null });
      return;
    }
    const result = location.state?.leaderboardTournamentResult;
    if (!result || !tournament?.pendingHumanMatch) return;
    const resultId = result.matchId;
    if (!resultId || tournament.completedMatchIds.includes(resultId) || processedResultIdsRef.current.has(resultId)) {
      navigate(location.pathname, { replace: true, state: null });
      playNextMatchLockRef.current = false;
      return;
    }
    // Protect against duplicate result navigation and React StrictMode effect replay.
    processedResultIdsRef.current.add(resultId);
    const [oneId, twoId] = tournament.pendingHumanMatch.fighterIds;
    const playerWon = Boolean(result.won);
    const draw = Boolean(result.draw);
    const winnerId = draw ? null : playerWon ? player?.id : (oneId === player?.id ? twoId : oneId);
    const previousPlayerRank = Number(tournament.matchDayStartPlayerRank) || getLeaderboardStandings(tournament.participants).findIndex((fighter) => fighter.isPlayer) + 1;
    let updatedParticipants = applyLeaderboardMatch(
      tournament.participants.map((fighter) => ({ ...fighter })),
      oneId,
      twoId,
      { draw, winnerId, damageOne: oneId === player?.id ? (result.damageDealt || 0) : (result.opponentDamageDealt || 0), damageTwo: twoId === player?.id ? (result.damageDealt || 0) : (result.opponentDamageDealt || 0), hitsOne: oneId === player?.id ? (result.attacksUsed || 0) : (result.opponentAttacksUsed || 0), hitsTwo: twoId === player?.id ? (result.attacksUsed || 0) : (result.opponentAttacksUsed || 0) },
    );
    const isFinalMatch = Boolean(tournament.pendingHumanMatch.isFinal);
    const finalChallengeWinner = isFinalMatch
      ? getLeaderboardChallengeWinner(updatedParticipants, tournament.phaseChallenge)
      : null;
    if (isFinalMatch && finalChallengeWinner) {
      updatedParticipants = awardLeaderboardChallengeBonus(updatedParticipants, finalChallengeWinner.id);
    }
    const nextPlayerRank = getLeaderboardStandings(updatedParticipants).findIndex((fighter) => fighter.isPlayer) + 1;
    const rankMovement = { from: previousPlayerRank, to: nextPlayerRank, delta: previousPlayerRank - nextPlayerRank };
    const finalWinnerId = isFinalMatch
      ? getLeaderboardStandings(updatedParticipants.filter((fighter) => !fighter.eliminated))[0]?.id
      : null;
    const completedChallengeHistory = isFinalMatch && tournament.phaseChallenge
      ? [...(tournament.challengeHistory ?? []), {
          phaseIndex: tournament.phaseIndex,
          challenge: tournament.phaseChallenge,
          winnerId: finalChallengeWinner?.id ?? null,
          winningScore: finalChallengeWinner ? Number(finalChallengeWinner.phaseStats?.[tournament.phaseChallenge.metric]) || 0 : 0,
          bonusPoints: finalChallengeWinner ? LEADERBOARD_CHALLENGE_BONUS : 0,
        }]
      : tournament.challengeHistory;
    if (isFinalMatch && tournament.phaseChallenge) {
      setChallengeResultReveal({ challenge: tournament.phaseChallenge, winner: finalChallengeWinner });
    }
    const resolvedMatchDay = tournament.matchDay + 1;
    const resolvedTournament = {
      ...tournament,
      participants: updatedParticipants,
      rankMovement,
      challengeHistory: completedChallengeHistory,
      matchDay: resolvedMatchDay,
      matchDayStarted: false,
      matchDayStartPlayerRank: null,
      pendingHumanMatch: null,
      pendingCpuPairings: [],
      completedMatchIds: [...new Set([...(tournament.completedMatchIds || []), resultId])],
      pairHistory: [...new Set([...(tournament.pairHistory || []), [oneId, twoId].sort().join("::")])],
      status: isFinalMatch ? "complete" : "ready",
      winnerId: finalWinnerId || tournament.winnerId,
    };
    // Persist the cleared pending match synchronously. If this page remounts,
    // it must never offer an already-resolved battle as CONTINUE MATCH.
    saveLeaderboardTournament(resolvedTournament);
    setTournament(resolvedTournament);
    setRankMovementReveal({ ...rankMovement, resolvePhase: !isFinalMatch && resolvedMatchDay >= getLeaderboardPhase(tournament).matches });
    setMessage(draw ? "The match ended in a draw. Both fighters earned 3 points." : playerWon ? "Victory! You earned 5 points." : "Defeat. You earned 1 point.");
    playNextMatchLockRef.current = false;
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, tournament, navigate, player?.id]);

  useEffect(() => {
    // Rank movement is the bridge between the immediate match result and the
    // phase wrap-up. Never let it cover the challenge-results presentation.
    if (!rankMovementReveal || challengeResultReveal || eliminationReveal || showTournamentIntro || specialPhaseReveal) return undefined;
    const timer = window.setTimeout(() => {
      const shouldResolvePhase = rankMovementReveal.resolvePhase;
      fadeCinematic(setRankMovementReveal, null, () => { if (shouldResolvePhase) advancePhase(); });
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [rankMovementReveal, challengeResultReveal, eliminationReveal, showTournamentIntro, specialPhaseReveal]);

  useEffect(() => {
    if (!nextPhaseReveal || eliminationReveal || challengeResultReveal || rankMovementReveal || showTournamentIntro) return undefined;
    const timer = window.setTimeout(() => fadeCinematic(setNextPhaseReveal, null, () => setShowChallengeReveal(true)), 3600);
    return () => window.clearTimeout(timer);
  }, [nextPhaseReveal, eliminationReveal, challengeResultReveal, rankMovementReveal, showTournamentIntro]);

  useEffect(() => {
    // Let the challenge-result sequence finish first; only then start the
    // elimination reveal's display timer so the eliminators are not hidden
    // underneath the longer podium animation.
    if (!eliminationReveal || challengeResultReveal) return undefined;
    const timer = window.setTimeout(() => fadeCinematic(setEliminationReveal), 5600);
    return () => window.clearTimeout(timer);
  }, [eliminationReveal, challengeResultReveal]);

  useEffect(() => {
    if (!showTournamentIntro) return undefined;
    const timer = window.setTimeout(() => fadeCinematic(setShowTournamentIntro, false), 3200);
    return () => window.clearTimeout(timer);
  }, [showTournamentIntro]);

  useEffect(() => {
    // Do not let a phase announcement expire behind another cinematic.
    // Its full display duration starts only when it is actually visible.
    if (!showChallengeReveal || showTournamentIntro || challengeResultReveal || eliminationReveal || specialPhaseReveal || rankMovementReveal) return undefined;
    const timer = window.setTimeout(() => fadeCinematic(setShowChallengeReveal, false), 6500);
    return () => window.clearTimeout(timer);
  }, [showChallengeReveal, showTournamentIntro, challengeResultReveal, eliminationReveal, specialPhaseReveal, rankMovementReveal]);

  const beginTournament = () => {
    const selected = selectableFighters.find((fighter) => fighter.id === selectedPlayerId);
    if (!selected) {
      setMessage("Choose one of your unlocked fighters before starting.");
      return;
    }
    const cpuPool = tournamentRoster.filter((fighter) => fighter.id !== selected.id);
    // Fisher–Yates shuffle: all 15 CPU entrants are unique and randomized.
    const randomizedCpuPool = [...cpuPool];
    for (let index = randomizedCpuPool.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [randomizedCpuPool[index], randomizedCpuPool[swapIndex]] =
        [randomizedCpuPool[swapIndex], randomizedCpuPool[index]];
    }
    // The roster currently has 16 eligible CPU candidates after excluding
    // the selected fighter, but the league needs only 15 CPU entrants.
    // Keep the player plus a random, unique sample of exactly 15 opponents.
    if (randomizedCpuPool.length < 15) {
      setMessage("The tournament needs 15 available CPU fighters in addition to your selection.");
      return;
    }
    const ordered = [selected, ...randomizedCpuPool.slice(0, 15)];
    finalRevealStartedRef.current = false;
    finalRevealCompletedRef.current = false;
    setFinalResultsReveal(null);
    const next = createLeaderboardTournament(selected, ordered);
    next.status = "ready";
    next.playerSeed = 0;
    setTournament(next);
    setShowTournamentIntro(true);
    setShowChallengeReveal(true);
    setMessage("Your 16-fighter league is ready. Every active fighter will receive an opponent.");
  };

  const simulateCpuPairings = (current, pairings, roundLimit) => {
    let participants = current.participants.map((fighter) => ({ ...fighter }));
    const completedIds = [];
    const history = [];
    let humanPair = null;
    pairings.forEach((pair) => {
      const [oneId, twoId] = pair.fighterIds;
      const one = participants.find((fighter) => fighter.id === oneId);
      const two = participants.find((fighter) => fighter.id === twoId);
      const pairKey = [oneId, twoId].sort().join("::");
      if (!one || !two) return;
      // Defensive idempotency: a stale/replayed matchday must not award the
      // same CPU pairing twice.
      if (current.completedMatchIds?.includes(pair.id) || current.pairHistory?.includes(pairKey)) return;
      if (one.isPlayer || two.isPlayer) {
        humanPair = pair;
        return;
      }
      const result = simulateCpuMatch(one, two, roundLimit);
      participants = applyLeaderboardMatch(participants, oneId, twoId, result);
      completedIds.push(pair.id);
      history.push([oneId, twoId].sort().join("::"));
    });
    return { participants, humanPair, completedIds, history };
  };

  const playNextMatch = () => {
    if (!tournament || tournament.status === "complete" || playNextMatchLockRef.current) return;
    playNextMatchLockRef.current = true;
    if (tournament.participants.filter((fighter) => !fighter.eliminated).length % 2 !== 0) {
      setMessage("Matchmaking blocked: the active participant count must always be even.");
      playNextMatchLockRef.current = false;
      return;
    }
    const currentPhase = getLeaderboardPhase(tournament);
    // Include phase and matchday in the identity. Pair-only IDs collided when
    // opponents met again in a later phase, making valid results look stale.
    const pairings = createLeaderboardPairings(
      tournament.participants,
      tournament.pairHistory,
    ).map((pair) => ({
      ...pair,
      id: `${tournament.id}-phase-${tournament.phaseIndex}-day-${tournament.matchDay + 1}-${pair.id}`,
    }));
    const isGrandFinal = tournament.phaseIndex >= LEADERBOARD_PHASES.length + 1;
    if (isGrandFinal) {
      const finalPair = pairings[0];
      if (!finalPair) {
        setMessage("The grand final could not be paired. The active roster must contain exactly two fighters.");
        playNextMatchLockRef.current = false;
        return;
      }
      const [oneId, twoId] = finalPair.fighterIds;
      const one = tournament.participants.find((fighter) => fighter.id === oneId);
      const two = tournament.participants.find((fighter) => fighter.id === twoId);
      if (one.isPlayer || two.isPlayer) {
        const opponentId = one.isPlayer ? twoId : oneId;
        const finalMatch = { ...finalPair, isFinal: true };
        const pendingFinalTournament = { ...tournament, pendingHumanMatch: finalMatch, pendingCpuPairings: [], matchDayStarted: false, matchDayStartPlayerRank: getLeaderboardStandings(tournament.participants).findIndex((fighter) => fighter.isPlayer) + 1 };
        saveLeaderboardTournament(pendingFinalTournament);
        setTournament(pendingFinalTournament);
        setOpponentIntro({
          match: finalMatch,
          opponentId,
          opponent: one.isPlayer ? two : one,
          position: getLeaderboardStandings(tournament.participants).findIndex((fighter) => fighter.id === opponentId) + 1,
          roundLimit: currentPhase.roundLimit,
          isFinal: true,
        });
        return;
      }
      const finalResult = simulateCpuMatch(one, two, currentPhase.roundLimit);
      let finalParticipants = applyLeaderboardMatch(
        tournament.participants.map((fighter) => ({ ...fighter })),
        oneId,
        twoId,
        finalResult,
      );
      const finalChallengeWinner = getLeaderboardChallengeWinner(finalParticipants, tournament.phaseChallenge);
      if (finalChallengeWinner) finalParticipants = awardLeaderboardChallengeBonus(finalParticipants, finalChallengeWinner.id);
      const champion = getLeaderboardStandings(finalParticipants.filter((fighter) => !fighter.eliminated))[0];
      const challengeHistory = tournament.phaseChallenge
        ? [...(tournament.challengeHistory ?? []), {
            phaseIndex: tournament.phaseIndex,
            challenge: tournament.phaseChallenge,
            winnerId: finalChallengeWinner?.id ?? null,
            winningScore: finalChallengeWinner ? Number(finalChallengeWinner.phaseStats?.[tournament.phaseChallenge.metric]) || 0 : 0,
            bonusPoints: finalChallengeWinner ? LEADERBOARD_CHALLENGE_BONUS : 0,
          }]
        : tournament.challengeHistory;
      if (tournament.phaseChallenge) setChallengeResultReveal({ challenge: tournament.phaseChallenge, winner: finalChallengeWinner });
      setTournament({
        ...tournament,
        participants: finalParticipants,
        challengeHistory,
        status: "complete",
        winnerId: champion?.id,
        matchDay: 1,
        matchDayStarted: false,
        completedMatchIds: [...tournament.completedMatchIds, finalPair.id],
        pairHistory: [...tournament.pairHistory, [oneId, twoId].sort().join("::")],
      });
      setMessage("The grand final is complete. The champion has been crowned!");
      playNextMatchLockRef.current = false;
      return;
    }
    const humanPair = pairings.find((pair) => pair.fighterIds.some((id) => id === player?.id));
    if (humanPair) {
      const [oneId, twoId] = humanPair.fighterIds;
      const opponentId = oneId === player.id ? twoId : oneId;
      const opponent = tournament.participants.find((fighter) => fighter.id === opponentId);
      const pending = { ...tournament, pendingHumanMatch: humanPair, pendingCpuPairings: pairings.filter((pair) => pair.id !== humanPair.id), matchDayStarted: false, matchDayStartPlayerRank: getLeaderboardStandings(tournament.participants).findIndex((fighter) => fighter.isPlayer) + 1 };
      saveLeaderboardTournament(pending);
      setTournament(pending);
      setOpponentIntro({ match: humanPair, opponentId, opponent, position: getLeaderboardStandings(tournament.participants).findIndex((fighter) => fighter.id === opponentId) + 1, roundLimit: currentPhase.roundLimit, isFinal: false });
      return;
    }
    // CPU-only matchdays may still resolve immediately if the player was eliminated.
    const simulated = simulateCpuPairings(tournament, pairings, currentPhase.roundLimit);
    const updated = { ...tournament, participants: simulated.participants, completedMatchIds: [...tournament.completedMatchIds, ...simulated.completedIds], pairHistory: [...tournament.pairHistory, ...simulated.history], matchDayStarted: true };
    updated.matchDay += 1;
    updated.matchDayStarted = false;
    // Persist CPU-only matchdays before returning control to the player so a
    // reload cannot replay those same wins and award duplicate league points.
    saveLeaderboardTournament(updated);
    setTournament(updated);
    setMessage("CPU matchday simulated. Continue to the next matchday.");
    playNextMatchLockRef.current = false;
  };

  const resumePendingMatch = () => {
    if (!tournament?.pendingHumanMatch || !player) return;
    const [oneId, twoId] = tournament.pendingHumanMatch.fighterIds;
    const opponentId = oneId === player.id ? twoId : oneId;
    const opponent = tournament.participants.find((fighter) => fighter.id === opponentId);
    const currentPhase = getLeaderboardPhase(tournament);
    setOpponentIntro({
      match: tournament.pendingHumanMatch,
      opponentId,
      opponent,
      position: getLeaderboardStandings(tournament.participants).findIndex((fighter) => fighter.id === opponentId) + 1,
      roundLimit: currentPhase.roundLimit,
      isFinal: Boolean(tournament.pendingHumanMatch.isFinal),
    });
  };

  const enterIntroducedMatch = () => {
    if (!opponentIntro || !player || !tournament) return;
    const { match, opponentId, opponent, roundLimit, isFinal } = opponentIntro;
    // CPU pairings are resolved only when the player commits to entering battle.
    if (!isFinal && tournament.pendingCpuPairings?.length) {
      const beforeRank = Number(tournament.matchDayStartPlayerRank) || getLeaderboardStandings(tournament.participants).findIndex((fighter) => fighter.isPlayer) + 1;
      const simulated = simulateCpuPairings(tournament, tournament.pendingCpuPairings, roundLimit);
      const resolved = { ...tournament, participants: simulated.participants, completedMatchIds: [...new Set([...(tournament.completedMatchIds || []), ...simulated.completedIds])], pairHistory: [...new Set([...(tournament.pairHistory || []), ...simulated.history])], pendingCpuPairings: [], matchDayStarted: true, matchDayStartPlayerRank: beforeRank };
      saveLeaderboardTournament(resolved);
      setTournament(resolved);
    } else {
      const ready = { ...tournament, matchDayStarted: true };
      saveLeaderboardTournament(ready);
      setTournament(ready);
    }
    navigate("/battle", {
      state: {
        gameMode: "leaderboard-tournament",
        leaderboardTournament: true,
        leaderboardTournamentId: tournament.id,
        leaderboardTournamentMatchId: match.id,
        leaderboardTournamentRoundLimit: roundLimit,
        playerId: player.id,
        opponentId,
        difficulty: opponent?.difficulty || "Normal",
        opponentDifficulty: opponent?.difficulty || "Normal",
        leaderboardTournamentFinal: Boolean(isFinal),
      },
    });
    setOpponentIntro(null);
  };

  const advancePhase = () => {
    if (!tournament) return;
    const currentPhase = getLeaderboardPhase(tournament);
    const challengeWinner = getLeaderboardChallengeWinner(tournament.participants, tournament.phaseChallenge);
    const challengeHistory = [...(tournament.challengeHistory ?? []), {
      phaseIndex: tournament.phaseIndex,
      challenge: tournament.phaseChallenge,
      winnerId: challengeWinner?.id ?? null,
      winningScore: challengeWinner ? Number(challengeWinner.phaseStats?.[tournament.phaseChallenge?.metric]) || 0 : 0,
      bonusPoints: challengeWinner ? LEADERBOARD_CHALLENGE_BONUS : 0,
    }];
    let participants = awardLeaderboardChallengeBonus(
      tournament.participants.map((fighter) => ({ ...fighter })),
      challengeWinner?.id,
    );
    if (tournament.phaseChallenge) {
      const challengeMetric = tournament.phaseChallenge.metric;
      const phaseStandings = participants
        .filter((fighter) => !fighter.eliminated)
        .sort((a, b) =>
          (Number(b.phaseStats?.[challengeMetric]) || 0) -
          (Number(a.phaseStats?.[challengeMetric]) || 0) ||
          (Number(b.points) || 0) - (Number(a.points) || 0)
        );
      setChallengeResultReveal({ challenge: tournament.phaseChallenge, winner: challengeWinner, bonusPoints: challengeWinner ? LEADERBOARD_CHALLENGE_BONUS : 0, revealPlacements: true, lowerPlacements: phaseStandings.slice(3).reverse(), podium: [phaseStandings[2], phaseStandings[1], phaseStandings[0]].filter(Boolean), leaderboard: phaseStandings, stage: 0 });
    }
    const eliminationCount = getLeaderboardEliminationCount(tournament);
    const ordered = getLeaderboardStandings(participants.filter((fighter) => !fighter.eliminated));
    const eliminatedFighters = ordered.slice(-eliminationCount).reverse();
    setEliminationReveal(eliminatedFighters.length ? eliminatedFighters : null);
    const eliminatedIds = new Set(eliminatedFighters.map((fighter) => fighter.id));
    participants = participants.map((fighter) => ({
      ...fighter,
      eliminated: fighter.eliminated || eliminatedIds.has(fighter.id),
    }));
    const remaining = participants.filter((fighter) => !fighter.eliminated).length;
    if (remaining % 2 !== 0) {
      setMessage("Elimination cancelled: it would leave an odd number of active fighters.");
      return;
    }
    if (tournament.phaseIndex < LEADERBOARD_PHASES.length - 1) {
      const nextChallenge = rollLeaderboardChallenge();
      participants = participants.map((fighter) => ({ ...fighter, phaseStats: { damage: 0, hits: 0, wins: 0 } }));
      setTournament({ ...tournament, participants, challengeHistory, phaseChallenge: nextChallenge, phaseIndex: tournament.phaseIndex + 1, pairHistory: [], matchDay: 0, matchDayStarted: false, status: "ready" });
      setShowChallengeReveal(false);
      setNextPhaseReveal({ title: "PHASE " + (tournament.phaseIndex + 2), subtitle: LEADERBOARD_PHASES[tournament.phaseIndex + 1]?.label || "NEXT ROUND", remaining, eliminated: eliminationCount });
      setMessage("Phase complete. " + eliminationCount + " fighters eliminated; " + remaining + " remain.");
      return;
    }
    const standingsNow = getLeaderboardStandings(participants.filter((fighter) => !fighter.eliminated));
    if (remaining === 6) {
      const leaderGap = standingsNow[0].points - standingsNow[1].points;
      const lastGap = standingsNow[0].points - standingsNow[5].points;
      const topThreeGap = standingsNow[0].points - standingsNow[2].points;
      if (leaderGap > 17) {
        participants = participants.map((fighter) => ({ ...fighter, eliminated: fighter.id !== standingsNow[0].id }));
        setTournament({ ...tournament, participants, challengeHistory, status: "complete", winnerId: standingsNow[0].id });
        setSpecialPhaseReveal({ kind: "dominant", title: "AN UNTOUCHABLE LEADER", message: standingsNow[0].name + " leads second place by " + leaderGap + " points, exceeding the 17-point cutoff. The league is over — the champion has been decided." });
        setMessage("The leader has an insurmountable 17-point lead. Tournament results are ready.");
        return;
      }
      // Provisional interpretation for review: the "top three close" comparison
      // uses first place versus third place. This is intentionally isolated here.
      const specialBlock = lastGap <= 13
        ? { id: "extended", label: "EXTENDED CHAMPIONSHIP", matches: 3, roundLimit: 10, eliminate: 2 }
        : topThreeGap <= 13
          ? { id: "close-top-three", label: "TOP-THREE SHOWDOWN", matches: 2, roundLimit: 10, eliminate: 4 }
          : { id: "standard-championship", label: "CHAMPIONSHIP PHASE", matches: 2, roundLimit: 10, eliminate: 2 };
      const nextChallenge = rollLeaderboardChallenge();
      participants = participants.map((fighter) => ({ ...fighter, phaseStats: { damage: 0, hits: 0, wins: 0 } }));
      setTournament({ ...tournament, participants, challengeHistory, phaseChallenge: nextChallenge, phaseIndex: LEADERBOARD_PHASES.length, specialBlock, pairHistory: [], matchDay: 0, matchDayStarted: false, status: "ready" });
      setShowChallengeReveal(false);
      setNextPhaseReveal({ title: "CHAMPIONSHIP ROUND", subtitle: specialBlock.label, remaining, eliminated: eliminationCount });
      if (specialBlock.id === "extended") setSpecialPhaseReveal({ kind: "extended", title: "THE FIELD IS WIDE OPEN", message: "The leader-to-last-place gap is " + lastGap + " points (13 or fewer). Three-match blocks begin now; two contenders will be eliminated after every block." });
      else if (specialBlock.id === "close-top-three") setSpecialPhaseReveal({ kind: "elite", title: "A THREE-WAY TITLE FIGHT", message: "The leader-to-third-place gap is " + topThreeGap + " points (13 or fewer). Two matches remain before four contenders are eliminated." });
      else setSpecialPhaseReveal({ kind: "disappointed", title: "NOT COMPETITIVE ENOUGH", message: "The leader-to-last-place gap is " + lastGap + " points and the leader-to-third-place gap is " + topThreeGap + ". No special rivalry rule was triggered, so the standard championship rules will apply." });
      setMessage(specialBlock.label + " begins. " + remaining + " fighters remain.");
      return;
    }
    if (remaining > 2) {
      const specialBlock = { ...(tournament.specialBlock || { id: "extended", label: "EXTENDED CHAMPIONSHIP", roundLimit: 10 }), matches: 3, eliminate: 2 };
      const nextChallenge = rollLeaderboardChallenge();
      participants = participants.map((fighter) => ({ ...fighter, phaseStats: { damage: 0, hits: 0, wins: 0 } }));
      setTournament({ ...tournament, participants, challengeHistory, phaseChallenge: nextChallenge, specialBlock, pairHistory: [], matchDay: 0, matchDayStarted: false, status: "ready" });
      setShowChallengeReveal(false);
      setNextPhaseReveal({ title: "CHAMPIONSHIP ROUND", subtitle: specialBlock.label, remaining, eliminated: eliminationCount });
      setMessage("The championship continues. Two more fighters will be eliminated after this block.");
    } else {
      const finalStandings = getLeaderboardStandings(participants.filter((fighter) => !fighter.eliminated));
      const pointsNeededToCatch = 5 + LEADERBOARD_CHALLENGE_BONUS;
      const finalLead = (Number(finalStandings[0]?.points) || 0) - (Number(finalStandings[1]?.points) || 0);
      // The runner-up can earn at most 5 match points plus 3 challenge points.
      // A lead greater than 8 cannot be tied, so skip the unnecessary grand final.
      if (finalLead > pointsNeededToCatch) {
        const champion = finalStandings[0];
        setTournament({
          ...tournament,
          participants,
          challengeHistory,
          status: "complete",
          winnerId: champion.id,
          matchDay: tournament.matchDay,
          matchDayStarted: false,
          pendingHumanMatch: null,
          pendingCpuPairings: [],
          rewardClaimed: false,
          finalDecidedEarly: true,
        });
        setSpecialPhaseReveal({
          kind: "dominant",
          title: "THE CROWN IS SECURED",
          message: champion.name + " leads by " + finalLead + " points. Second place can earn only 8 more points, so the title is mathematically decided. No extra match is needed.",
        });
        setMessage("The champion is mathematically confirmed. The podium is ready!");
        return;
      }
      const nextChallenge = rollLeaderboardChallenge();
      participants = participants.map((fighter) => ({ ...fighter, phaseStats: { damage: 0, hits: 0, wins: 0 } }));
      setTournament({
        ...tournament,
        participants,
        challengeHistory,
        phaseChallenge: nextChallenge,
        phaseIndex: LEADERBOARD_PHASES.length + 1,
        specialBlock: { id: "grand-final", label: "GRAND FINAL", matches: 1, roundLimit: 10, eliminate: 0 },
        pairHistory: [],
        matchDay: 0,
        matchDayStarted: false,
        status: "ready",
      });
      setShowChallengeReveal(false);
      setNextPhaseReveal({ title: "THE GRAND FINAL", subtitle: "FINAL ROUND · TWO CONTENDERS", remaining, eliminated: eliminationCount });
      setMessage("Only two contenders remain. The grand final begins!");
    }
  };

  const finishRewards = () => {
    if (!tournament || tournament.rewardClaimed) return;
    const finalStandings = getLeaderboardStandings(tournament.participants);
    const place = finalStandings.findIndex((fighter) => fighter.isPlayer) + 1;
    const reward = LEADERBOARD_TOURNAMENT_REWARDS[place] || 0;
    const rewardKey = `wildCardsLeaderboardReward_${tournament.id}`;
    let alreadyPaid = false;
    try { alreadyPaid = localStorage.getItem(rewardKey) === "true"; } catch {}
    if (reward > 0 && !alreadyPaid) {
      addCoins(reward);
      try { localStorage.setItem(rewardKey, "true"); } catch {}
    }
    if (place === 1) unlockAchievement("ranking-champion");
    setTournament({ ...tournament, rewardClaimed: true, playerPlacement: place, playerReward: reward });
    setMessage(reward ? `You automatically received ${reward.toLocaleString()} coins for ${place}${place === 1 ? "st" : place === 2 ? "nd" : place === 3 ? "rd" : "th"} place.` : "Tournament complete. 16th place receives 0 coins.");
  };

  useEffect(() => {
    if (isFinished && !tournament.rewardClaimed) finishRewards();
  }, [isFinished, tournament?.rewardClaimed]);

  useEffect(() => {
    const playerPlace = standings.findIndex((fighter) => fighter.isPlayer) + 1;
    if (
      isFinished &&
      playerPlace === 1 &&
      !unlocked.has("yoruichi") &&
      tournament.yoruichiInviteSeen !== true &&
      (!tournament.playerReward || tournament.coinRewardRevealSeen === true) &&
      !showCoinRewardReveal &&
      finalRevealCompletedRef.current &&
      !finalResultsReveal &&
      !challengeResultReveal &&
      !showYoruichiInvite
    ) {
      const updated = { ...tournament, yoruichiInviteSeen: true };
      setTournament((current) => current ? { ...current, yoruichiInviteSeen: true } : current);
      setShowYoruichiInvite(true);
    }
  }, [isFinished, standings, tournament, finalResultsReveal, challengeResultReveal, showCoinRewardReveal, showYoruichiInvite, unlocked]);

  useEffect(() => {
    if (
      isFinished &&
      finalRevealCompletedRef.current &&
      Number(tournament.playerReward) > 0 &&
      tournament.coinRewardRevealSeen !== true &&
      !showCoinRewardReveal
    ) {
      setTournament((current) => current ? { ...current, coinRewardRevealSeen: true } : current);
      setShowCoinRewardReveal(true);
    }
  }, [isFinished, tournament, finalResultsReveal, showCoinRewardReveal]);

  const resetTournament = () => {
    saveLeaderboardTournament(null);
    setTournament(null);
    setOpponentIntro(null);
    setRankMovementReveal(null);
    setShowResumePrompt(false);
    setSelectedPlayerId(selectableFighters[0]?.id || "");
    setMessage("");
    playNextMatchLockRef.current = false;
  };

  const canAdvancePhase = tournament && !tournament.pendingHumanMatch && !tournament.matchDayStarted &&
    tournament.matchDay >= phase.matches;

  return (
    <main className="wcl-screen">
      <header className="wcl-header">
        <button type="button" onClick={() => { if (tournament) saveLeaderboardTournament(tournament); navigate("/"); }}>{tournament ? "SAVE & EXIT" : "← HOME"}</button>
        {tournament && <button type="button" className="wcl-reset-header" onClick={resetTournament}>RESET TOURNAMENT</button>}
        <div><span>WILD CARDS</span><strong>LEADERBOARD TOURNAMENT</strong></div>
        <span className="wcl-header-count">16 CONTENDERS</span>
      </header>

      {!tournament ? showResumePrompt && savedTournament ? (
        <section className="wcl-resume-screen">
          <div className="wcl-resume-card">
            <p className="wcl-kicker">YOUR LEAGUE IS WAITING</p>
            <h1>CONTINUE YOUR TOURNAMENT?</h1>
            <p>Saved progress found · {savedTournament.participants?.filter((fighter) => !fighter.eliminated).length ?? 0} fighters remain · Phase {(savedTournament.phaseIndex ?? 0) + 1}</p>
            {savedTournament.pendingHumanMatch ? (
              <button type="button" className="wcl-primary" onClick={() => {
                const savedPlayer = savedTournament.participants.find((fighter) => fighter.isPlayer);
                const [oneId, twoId] = savedTournament.pendingHumanMatch.fighterIds;
                const opponentId = oneId === savedPlayer?.id ? twoId : oneId;
                const savedOpponent = savedTournament.participants.find((fighter) => fighter.id === opponentId);
                const savedPhase = getLeaderboardPhase(savedTournament);
                setTournament(savedTournament);
                setShowResumePrompt(false);
                setOpponentIntro({
                  match: savedTournament.pendingHumanMatch,
                  opponentId,
                  opponent: savedOpponent,
                  position: getLeaderboardStandings(savedTournament.participants).findIndex((fighter) => fighter.id === opponentId) + 1,
                  roundLimit: savedPhase.roundLimit,
                  isFinal: Boolean(savedTournament.pendingHumanMatch.isFinal),
                });
              }}>CONTINUE MATCH ▶</button>
            ) : (
              <button type="button" className="wcl-primary" onClick={() => { setTournament(savedTournament); setShowResumePrompt(false); }}>CONTINUE TOURNAMENT</button>
            )}
            <button type="button" className="wcl-secondary" onClick={resetTournament}>RESET & START NEW TOURNAMENT</button>
          </div>
        </section>
      ) : (
        <section className="wcl-setup">
          <p className="wcl-kicker">A DIFFERENT KIND OF CHAMPIONSHIP</p>
          <h1>THE LEAGUE</h1>
          <p>Sixteen fighters. No brackets. Every contender fights their way up the leaderboard.</p>
          <div className="wcl-roster-grid">
            {selectableFighters.map((fighter) => (
              <FighterCard key={fighter.id} fighter={fighter} selected={selectedPlayerId === fighter.id} onClick={() => setSelectedPlayerId(fighter.id)} />
            ))}
          </div>
          <button className="wcl-primary" type="button" disabled={!selectedPlayerId} onClick={beginTournament}>START 16-FIGHTER LEAGUE</button>
          <p className="wcl-roster-note">Your chosen fighter plus 15 randomly selected CPU contenders. Yoruichi is reserved for the secret champion challenge.</p>
        </section>
      ) : (
        <div className="wcl-layout">
          <aside className="wcl-player-profile">
            <div className="wcl-profile-topline"><span>YOUR CONTENDER</span><strong>#{standings.findIndex((fighter) => fighter.isPlayer) + 1 || "—"}</strong></div>
            <div className="wcl-profile-art"><img src={imageFor(fighterFor(player?.id))} alt={player?.name || "Your fighter"} /></div>
            <h2>{player?.name || "YOUR FIGHTER"}</h2>
            <span className="wcl-profile-tag">WILD CARDS · LEAGUE ENTRY</span>
            <div className="wcl-record-grid">
              <div><strong>{player?.wins ?? 0}</strong><span>WINS</span></div>
              <div><strong>{player?.losses ?? 0}</strong><span>LOSSES</span></div>
              <div><strong>{player?.draws ?? 0}</strong><span>DRAWS</span></div>
            </div>
            <div className="wcl-challenge-rank-card">
              <span>CHALLENGE LEADERBOARD</span>
              <strong>{playerChallengeRank ? `#${playerChallengeRank}` : "—"} <small>/ {challengeStandings.length}</small></strong>
              <p>{tournament.phaseChallenge?.title || "CURRENT PHASE"}</p>
              <em>{Number(player?.phaseStats?.[tournament.phaseChallenge?.metric || "damage"]) || 0} {tournament.phaseChallenge?.metric === "damage" ? "DAMAGE" : tournament.phaseChallenge?.metric === "hits" ? "HITS" : "WINS"}</em>
            </div>
            <div className="wcl-elimination-count-card">
              <span>THIS PHASE'S ELIMINATIONS</span>
              <strong>{getLeaderboardEliminationCount(tournament)}</strong>
              <p>FIGHTERS WILL BE ELIMINATED</p>
              <em>{phase.label}</em>
            </div>
          </aside>
          <section className="wcl-main-panel">
            <div className="wcl-phase-heading">
              <div><span>PHASE {Math.min(tournament.phaseIndex + 1, 5)} · {phase.label}</span><h1>{isFinished ? "TOURNAMENT COMPLETE" : "THE LEAGUE CONTINUES"}</h1></div>
              <div className="wcl-round-counter"><strong>{activeCount}</strong><span>FIGHTERS LEFT</span></div>
            </div>
            <div className="wcl-progress-track"><span style={{ width: `${Math.min(100, (tournament.phaseIndex / 5) * 100)}%` }} /></div>
            {tournament.phaseChallenge && (
              <section className="wcl-challenge-card">
                <span>PHASE CHALLENGE · RANDOMLY SELECTED</span>
                <strong>{tournament.phaseChallenge.title}</strong>
                <p>{tournament.phaseChallenge.description}</p>
                <small>LEADER: {getLeaderboardChallengeWinner(tournament.participants, tournament.phaseChallenge)?.name || "NO LEADER YET"}</small>
                <small>PHASE CHALLENGE WINNER EARNS +{LEADERBOARD_CHALLENGE_BONUS} LEAGUE POINTS</small>
              </section>
            )}
            <div className="wcl-match-summary">
              <div><span>MATCHES THIS PHASE</span><strong>{Math.min(tournament.matchDay, phase.matches)} / {phase.matches}</strong></div>
              <div><span>BATTLE ROUND CAP</span><strong>{phase.roundLimit} ROUNDS</strong></div>
              <div><span>POINTS SYSTEM</span><strong>5 · 3 · 1</strong></div>
            </div>

            {message && <p className="wcl-message" role="status">{message}</p>}
            {isFinished ? (
              <section className="wcl-finish">
                <p className="wcl-kicker">FINAL STANDINGS</p>
                <h2>{player?.id === tournament.winnerId ? "CHAMPION!" : "TOURNAMENT COMPLETE"}</h2>
                <p>{tournament.playerPlacement ? `You finished ${tournament.playerPlacement}${tournament.playerPlacement === 1 ? "st" : tournament.playerPlacement === 2 ? "nd" : tournament.playerPlacement === 3 ? "rd" : "th"}.` : "Your final placement is shown in the leaderboard."}</p>
                <strong className="wcl-reward-claimed">+{(tournament.playerReward || 0).toLocaleString()} COINS · AUTOMATICALLY RECEIVED</strong>
                <div className="wcl-final-podium" aria-label="Final tournament podium">
                  {[standings[1], standings[0], standings[2]].map((fighter, index) => {
                    const place = [2, 1, 3][index];
                    return fighter ? (
                      <article className={"wcl-final-podium-place place-" + place} key={fighter.id}>
                        <span>{place === 1 ? "♛" : place === 2 ? "Ⅱ" : "Ⅲ"}</span>
                        <img src={imageFor(fighterFor(fighter.id))} alt="" />
                        <strong>{fighter.name}</strong>
                        <small>{place}{place === 1 ? "ST" : place === 2 ? "ND" : "RD"} PLACE</small>
                        <b>{(LEADERBOARD_TOURNAMENT_REWARDS[place] || 0).toLocaleString()} COINS</b>
                      </article>
                    ) : null;
                  })}
                </div>
                <div className="wcl-final-payout-list">
                  <h3>FINAL RANKINGS · COIN PAYOUTS</h3>
                  {standings.map((fighter, index) => {
                    const place = index + 1;
                    const payout = LEADERBOARD_TOURNAMENT_REWARDS[place] || 0;
                    return <div className="wcl-final-payout-row" key={fighter.id}>
                      <span>#{place}</span><img src={imageFor(fighterFor(fighter.id))} alt="" />
                      <strong>{fighter.name}</strong><b>{payout.toLocaleString()} COINS</b>
                    </div>;
                  })}
                </div>
                {standings[0]?.isPlayer && !unlocked.has("yoruichi") && <p className="wcl-reward-claimed">SPECIAL CHALLENGE INVITATION UNLOCKED</p>}
                {unlocked.has("yoruichi") && <p className="wcl-reward-claimed">SECRET CHAMPION DEFEATED · YORUICHI UNLOCKED</p>}
                <button type="button" className="wcl-secondary" onClick={resetTournament}>START A NEW TOURNAMENT</button>
              </section>
            ) : (
              <div className="wcl-actions wcl-actions-toolbar">
                {tournament.pendingHumanMatch ? (
                  <button type="button" className="wcl-primary wcl-next-challenger-button" onClick={resumePendingMatch}>FACE YOUR NEXT CHALLENGER <span aria-hidden="true">▶</span></button>
                ) : canAdvancePhase ? (
                  <button type="button" className="wcl-primary" onClick={advancePhase}>REVEAL ELIMINATIONS & CONTINUE</button>
                ) : (
                  <button type="button" className="wcl-primary" onClick={playNextMatch} disabled={tournament.matchDayStarted}>
                    {player?.eliminated ? "SIMULATE NEXT MATCHDAY" : "PLAY NEXT MATCHUP"}
                  </button>
                )}
                <button
                  type="button"
                  className="wcl-customize-attacks-button"
                  onClick={() => {
                    saveLeaderboardTournament(tournament);
                    navigate("/inventory", {
                      state: {
                        activeTab: "attacks",
                        returnTo: location.pathname,
                        selectionState: { leaderboardTournamentReturn: true },
                      },
                    });
                  }}
                >
                  <span className="wcl-customize-attacks-icon" aria-hidden="true">✦</span>
                  CUSTOMIZE ATTACKS
                  <span className="wcl-customize-attacks-arrow" aria-hidden="true">↗</span>
                </button>
                <button type="button" className="wcl-secondary wcl-save-game" onClick={() => { saveLeaderboardTournament(tournament); setMessage("GAME SAVED · Your league is ready whenever you return."); }}>SAVE GAME</button>
                <button type="button" className="wcl-leaderboard-toggle" onClick={() => setShowStandings((visible) => !visible)} aria-expanded={showStandings}>
                  {showStandings ? "HIDE CHALLENGE LEADERS" : "SHOW CHALLENGE LEADERS"} <span>{showStandings ? "−" : "+"}</span>
                </button>
              </div>
            )}
          </section>

          <aside className="wcl-standings-panel wcl-leaderboard-drawer wcl-league-leaderboard">
            {!showStandings && <>
              <div className="wcl-standings-heading">
                <div><span className="wcl-leaderboard-eyebrow">LIVE SEASON RANKINGS</span><h2>LEAGUE LEADERBOARD</h2><p>Overall league points</p></div>
                <strong>{standings.length} <small>FIGHTERS</small></strong>
              </div>
              <ol className="wcl-standings-list">
              {standings.map((fighter, index) => (
                <li key={fighter.id} style={{ "--rank-index": index }} className={[fighter.isPlayer ? "is-player" : "", fighter.eliminated ? "is-eliminated" : "", dangerZoneIds.has(fighter.id) ? "is-danger-zone" : ""].filter(Boolean).join(" ")} data-eliminated={fighter.eliminated ? "true" : "false"} data-danger-zone={dangerZoneIds.has(fighter.id) ? "true" : "false"}>
                  <button type="button" className="wcl-standing-profile-trigger" onClick={() => setSelectedProfileId(fighter.id)} aria-label={`View ${fighter.name}'s tournament profile${dangerZoneIds.has(fighter.id) ? ", currently in the elimination danger zone" : ""}`}>
                    <span className="wcl-rank">{String(index + 1).padStart(2, "0")}</span>
                    <img src={imageFor(fighterFor(fighter.id))} alt="" />
                    <span className="wcl-standing-name"><strong>{fighter.name}</strong><small>{fighter.isPlayer ? "YOU · PLAYER" : "TOURNAMENT CONTENDER"}</small>{dangerZoneIds.has(fighter.id) && <em className="wcl-danger-tag">⚠ DANGER ZONE · AT RISK</em>}{fighter.eliminated && <em className="wcl-ko-tag">K.O. · ELIMINATED</em>}</span>
                    <strong className="wcl-points">{Number(fighter.points || 0).toLocaleString()}<small>LEAGUE PTS</small></strong>
                    <span className="wcl-profile-open-hint">VIEW PROFILE ↗</span>
                  </button>
                </li>
              ))}
              </ol>
            </>}
            <button type="button" className="wcl-leaderboard-toggle wcl-challenge-toggle" onClick={() => setShowStandings((visible) => !visible)} aria-expanded={showStandings}>
              {showStandings ? "HIDE CHALLENGE LEADERBOARD" : "OPEN CHALLENGE LEADERBOARD"} <span>{showStandings ? "−" : "+"}</span>
            </button>
            {showStandings && <section className={`wcl-challenge-leaderboard wcl-challenge-theme-${tournament.phaseChallenge?.id || "damage"}`}>
              <div className="wcl-challenge-section-heading">
                <span>PHASE {Math.min((tournament.phaseIndex ?? 0) + 1, 5)} · LIVE CHALLENGE</span>
                <h2>CHALLENGE LEADERBOARD</h2>
                <strong>{tournament.phaseChallenge?.title || "CURRENT PHASE CHALLENGE"}</strong>
                <p>{tournament.phaseChallenge?.description || "Current phase challenge standings."}</p>
              </div>
              <div className="wcl-challenge-board-metric"><span>LIVE CHALLENGE SCORE</span><strong>{challengeMetricLabel}</strong></div>
              <ol className="wcl-standings-list">
                {challengeStandings.map((fighter, index) => (
                  <li key={fighter.id} style={{ "--rank-index": index }} className={fighter.isPlayer ? "is-player" : ""}>
                    <button type="button" className="wcl-standing-profile-trigger" onClick={() => setSelectedProfileId(fighter.id)} aria-label={`View ${fighter.name}'s tournament profile`}>
                      <span className="wcl-rank">{String(index + 1).padStart(2, "0")}</span>
                      <img src={imageFor(fighterFor(fighter.id))} alt="" />
                      <span className="wcl-standing-name"><strong>{fighter.name}</strong><small>{fighter.isPlayer ? "YOU · PLAYER" : "TOURNAMENT CONTENDER"}</small></span>
                      <strong className="wcl-points wcl-challenge-score">{challengeMetricValue(fighter).toLocaleString()}<small>{challengeMetricLabel}</small></strong>
                      <span className="wcl-profile-open-hint">VIEW PROFILE ↗</span>
                    </button>
                  </li>
                ))}
              </ol>
              {!challengeStandings.length && <p className="wcl-no-challenges">No active competitors are currently ranked for this challenge.</p>}
            </section>}
          </aside>
        </div>
      )}
      {selectedProfile && (
        <div className={"wcl-cinematic-overlay wcl-player-profile-overlay" + (cinematicExiting ? " is-exiting" : "")} role="dialog" aria-modal="true" aria-labelledby="wcl-profile-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) setSelectedProfileId(null); }}>
          <section className="wcl-player-detail-card">
            <button type="button" className="wcl-profile-close" onClick={() => setSelectedProfileId(null)} aria-label="Close player profile">×</button>
            <div className="wcl-player-detail-hero">
              <img src={imageFor(fighterFor(selectedProfile.id))} alt="" />
              <div>
                <span className="wcl-profile-eyebrow">{selectedProfile.isPlayer ? "YOUR TOURNAMENT PROFILE" : "TOURNAMENT CONTENDER"}</span>
                <h2 id="wcl-profile-dialog-title">{selectedProfile.name}</h2>
                <strong className="wcl-detail-rank">#{selectedProfileChallengeRank || "—"} <small>CHALLENGE RANK</small></strong>
                <span className="wcl-detail-overall-rank">OVERALL POSITION · #{selectedProfileRank || "—"}</span>
                <span className="wcl-detail-status">{selectedProfile.eliminated ? "ELIMINATED" : "ACTIVE CONTENDER"}</span>
                <span className="wcl-detail-current-score">{tournament.phaseChallenge?.title || "CURRENT CHALLENGE"} · {challengeMetricValue(selectedProfile).toLocaleString()} {challengeMetricLabel}</span>
              </div>
            </div>
            <div className="wcl-detail-record">
              <div><strong>{selectedProfile.wins ?? 0}</strong><span>WINS</span></div>
              <div><strong>{selectedProfile.losses ?? 0}</strong><span>LOSSES</span></div>
              <div><strong>{selectedProfile.draws ?? 0}</strong><span>DRAWS</span></div>
              <div><strong>{selectedProfile.points ?? 0}</strong><span>POINTS</span></div>
            </div>
            <div className="wcl-detail-bot-info">
              <span>COMPETITOR TYPE</span><strong>{selectedProfile.isPlayer ? "HUMAN PLAYER" : "CPU OPPONENT"}</strong>
              {!selectedProfile.isPlayer && <><span>BOT DIFFICULTY</span><strong className={`wcl-difficulty-${String(selectedProfile.difficulty || "normal").toLowerCase()}`}>{String(selectedProfile.difficulty || "NORMAL").toUpperCase()}</strong></>}
            </div>
            <div className="wcl-detail-challenges">
              <div className="wcl-detail-challenges-heading"><div><span>ACHIEVEMENTS</span><h3>CHALLENGE VICTORIES</h3></div><strong>{selectedProfileChallenges.length}<small>WON</small></strong></div>
              {selectedProfileChallenges.length ? (
                <ul>
                  {selectedProfileChallenges.map((entry, index) => (
                    <li key={`${entry.phaseIndex}-${entry.challenge?.id || index}`}>
                      <span className="wcl-detail-trophy">★</span>
                      <div><strong>{entry.challenge?.title || "PHASE CHALLENGE"}</strong><small>PHASE {Number(entry.phaseIndex) + 1} · {entry.challenge?.description || "Challenge winner"}</small></div>
                      <em>+{entry.bonusPoints ?? LEADERBOARD_CHALLENGE_BONUS} PTS</em>
                    </li>
                  ))}
                </ul>
              ) : <p className="wcl-no-challenges">No challenge victories recorded yet.</p>}
            </div>
            <button type="button" className="wcl-primary wcl-profile-done" onClick={() => setSelectedProfileId(null)}>CLOSE PROFILE</button>
          </section>
        </div>
      )}
      {rankMovementReveal && !challengeResultReveal && !eliminationReveal && !showTournamentIntro && !specialPhaseReveal && (
        <div className={"wcl-cinematic-overlay wcl-rank-reveal-overlay" + (cinematicExiting ? " is-exiting" : "")} role="dialog" aria-modal="true" aria-label="Leaderboard position update">
          <div className={"wcl-rank-reveal-card " + (rankMovementReveal.delta > 0 ? "up" : rankMovementReveal.delta < 0 ? "down" : "same")}>
            <p>LEADERBOARD UPDATE</p>
            <span className="wcl-rank-reveal-symbol">{rankMovementReveal.delta > 0 ? "▲" : rankMovementReveal.delta < 0 ? "▼" : "="}</span>
            <h2>{rankMovementReveal.delta > 0 ? "POSITION GAINED" : rankMovementReveal.delta < 0 ? "POSITION LOST" : "POSITION HELD"}</h2>
            <strong>#{rankMovementReveal.from} <span>→</span> #{rankMovementReveal.to}</strong>
            <p>{rankMovementReveal.delta > 0 ? "YOU CLIMBED " + rankMovementReveal.delta + " PLACE(S)" : rankMovementReveal.delta < 0 ? "YOU DROPPED " + Math.abs(rankMovementReveal.delta) + " PLACE(S)" : "YOU REMAINED IN THE SAME POSITION"}</p>
          </div>
        </div>
      )}
      {opponentIntro && (
        <div className={"wcl-cinematic-overlay wcl-opponent-intro-overlay" + (cinematicExiting ? " is-exiting" : "")} role="dialog" aria-modal="true" aria-labelledby="wcl-opponent-intro-title">
          <div className="wcl-opponent-intro-card">
            <p className="wcl-kicker">{opponentIntro.isFinal ? "THE GRAND FINAL" : "YOUR NEXT LEAGUE MATCH"}</p>
            <span className="wcl-opponent-intro-label">YOUR NEXT OPPONENT</span>
            <img src={imageFor(fighterFor(opponentIntro.opponentId))} alt="" />
            <h2 id="wcl-opponent-intro-title">{opponentIntro.opponent?.name || "UNKNOWN CONTENDER"}</h2>
            <div className="wcl-opponent-intro-stats">
              <span><small>LEADERBOARD POSITION</small><strong>#{opponentIntro.position || "—"}</strong></span>
              <span><small>CPU DIFFICULTY</small><strong>{String(opponentIntro.opponent?.difficulty || "NORMAL").toUpperCase()}</strong></span>
              <span><small>ROUND LIMIT</small><strong>{opponentIntro.roundLimit} ROUNDS</strong></span>
            </div>
            <p className="wcl-opponent-intro-copy">The next contender is waiting. Prepare yourself.</p>
            <button className="wcl-primary" type="button" onClick={enterIntroducedMatch}>ENTER THE ARENA ▶</button>
            <button className="wcl-secondary" type="button" onClick={() => { fadeCinematic(setOpponentIntro); playNextMatchLockRef.current = false; }}>BACK TO LEADERBOARD</button>
          </div>
        </div>
      )}
      {showTournamentIntro && (
        <div className={"wcl-cinematic-overlay" + (cinematicExiting ? " is-exiting" : "")}>
          <div className="wcl-cinematic-card">
            <p>WILD CARDS PRESENTS</p>
            <h1>THE LEAGUE</h1>
            <strong>16 CONTENDERS. ONE CHAMPION.</strong>
            <span>YOUR JOURNEY TO THE TOP STARTS NOW</span>
          </div>
        </div>
      )}
      {nextPhaseReveal && !eliminationReveal && !challengeResultReveal && !rankMovementReveal && !showTournamentIntro && (
        <div key={"next-phase-" + nextPhaseReveal.title} className={"wcl-cinematic-overlay wcl-next-phase-overlay" + (cinematicExiting ? " is-exiting" : "")} role="dialog" aria-modal="true" aria-label="Next phase announcement">
          <div className="wcl-next-phase-card">
            <span className="wcl-next-phase-emblem" aria-hidden="true">✦</span>
            <p>THE LEAGUE MOVES FORWARD</p>
            <h2>{nextPhaseReveal.title}</h2>
            <strong>{nextPhaseReveal.subtitle}</strong>
            <div className="wcl-next-phase-stats">
              <span><b>{nextPhaseReveal.remaining}</b> CONTENDERS REMAIN</span>
              <span><b>{nextPhaseReveal.eliminated}</b> ELIMINATED</span>
            </div>
            <span className="wcl-next-phase-caption">A NEW CHAPTER. A NEW CHALLENGE.</span>
            <button className="wcl-primary" type="button" onClick={() => fadeCinematic(setNextPhaseReveal, null, () => setShowChallengeReveal(true))}>REVEAL THE CHALLENGE ▶</button>
          </div>
        </div>
      )}
      {showChallengeReveal && tournament?.phaseChallenge && !showTournamentIntro && !challengeResultReveal && !eliminationReveal && !specialPhaseReveal && !rankMovementReveal && (
        <div className={"wcl-cinematic-overlay" + (cinematicExiting ? " is-exiting" : "")}>
          <div className="wcl-challenge-reveal">
            <p>PHASE {tournament.phaseIndex + 1} · RANDOM CHALLENGE</p>
            <span className="wcl-challenge-reveal-emoji" role="img" aria-label="Challenge theme">{getChallengeEmoji(tournament.phaseChallenge)}</span>
            <h2>{tournament.phaseChallenge.title}</h2>
            <strong>{tournament.phaseChallenge.description}</strong>
            <span>EVERY CONTENDER IS BEING TRACKED</span>
          </div>
        </div>
      )}
      {challengeResultReveal && (
        <div key={challengeResultReveal.revealPlacements ? "challenge-placement-" + challengeResultReveal.stage : "challenge-result"} className={"wcl-cinematic-overlay wcl-result-reveal-overlay" + (cinematicExiting ? " is-exiting" : "")}>
          <div className="wcl-challenge-result">
            <p>PHASE {challengeResultReveal.revealPlacements ? (tournament?.phaseIndex ?? 0) + 1 : "CHALLENGE"} · RESULTS</p>
            <h2>{challengeResultReveal.challenge.title}</h2>
            <strong>CHALLENGE LEADER: {challengeResultReveal.winner?.name || "NO CLEAR WINNER"}</strong>
            {challengeResultReveal.winner && <span className="wcl-challenge-bonus-award">+{challengeResultReveal.bonusPoints ?? LEADERBOARD_CHALLENGE_BONUS} BONUS LEAGUE POINTS AWARDED</span>}
            {challengeResultReveal.revealPlacements && challengeResultReveal.stage < 3 ? (
              (() => {
                const place = 3 - challengeResultReveal.stage;
                const fighter = challengeResultReveal.podium[challengeResultReveal.stage];
                return fighter ? <div className={"wcl-podium-winner place-" + place}>
                  <span className="wcl-podium-place">{place === 1 ? "1ST PLACE" : place === 2 ? "2ND PLACE" : "3RD PLACE"}</span>
                  <img src={imageFor(fighterFor(fighter.id))} alt="" />
                  <strong>{fighter.name}</strong>
                  <span>{fighter.points} POINTS</span>
                </div> : <strong>RESULTS RECORDED</strong>;
              })()
            ) : challengeResultReveal.revealPlacements ? (
              <div className="wcl-challenge-final-leaderboard">
                <p>FINAL CHALLENGE LEADERBOARD</p>
                <ol className="wcl-standings-list">
                  {challengeResultReveal.leaderboard.map((fighter, index) => (
                    <li key={fighter.id} style={{ "--rank-index": index }} className={fighter.isPlayer ? "is-player" : ""}>
                      <span className="wcl-rank">#{index + 1}</span>
                      <img src={imageFor(fighterFor(fighter.id))} alt="" />
                      <span className="wcl-standing-name"><strong>{fighter.name}</strong><small>{fighter.isPlayer ? "YOU" : fighter.difficulty}</small></span>
                      <strong className="wcl-points wcl-challenge-score">
                        {Number(fighter.phaseStats?.[challengeResultReveal.challenge.metric]) || 0}
                        <small>{challengeResultReveal.challenge.metric === "damage" ? "DMG" : challengeResultReveal.challenge.metric === "hits" ? "HITS" : "WINS"}</small>
                      </strong>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <>
                <strong>{challengeResultReveal.winner?.name || "NO CLEAR WINNER"}</strong>
                <span>{challengeResultReveal.winner ? "TOP PERFORMER THIS PHASE" : "NO PERFORMANCE RECORDED"}</span>
              </>
            )}
            <button className="wcl-primary" type="button" onClick={() => fadeCinematic(setChallengeResultReveal)}>SKIP / CONTINUE</button>
          </div>
        </div>
      )}
      {eliminationReveal?.length > 0 && !challengeResultReveal && (
        <div key={`${tournament.phaseIndex}-${eliminationReveal.map((fighter) => fighter.id).join("-")}`} className={"wcl-cinematic-overlay wcl-elimination-overlay" + (cinematicExiting ? " is-exiting" : "")} role="dialog" aria-modal="true" aria-label="Tournament eliminations">
          <div className="wcl-elimination-card">
            <p>THE LEAGUE HAS SPOKEN</p>
            <h2>ELIMINATED</h2>
            <p className="wcl-elimination-subtitle">THE FOLLOWING CONTENDERS HAVE BEEN KNOCKED OUT</p>
            <div className="wcl-elimination-list">
              {eliminationReveal.map((fighter, index) => (
                <div className="wcl-eliminated-fighter" style={{ "--reveal-index": index }} key={`${tournament.phaseIndex}-${fighter.id}`}>
                  <img src={imageFor(fighterFor(fighter.id))} alt="" />
                  <strong>{fighter.name}</strong>
                  <span>✕</span>
                </div>
              ))}
            </div>
            <button className="wcl-primary" type="button" onClick={() => fadeCinematic(setEliminationReveal)}>CONTINUE THE LEAGUE</button>
          </div>
        </div>
      )}
      {specialPhaseReveal && !challengeResultReveal && !eliminationReveal && !rankMovementReveal && !showTournamentIntro && (
        <div key={"special-phase-" + specialPhaseReveal.kind} className={"wcl-cinematic-overlay wcl-special-overlay" + (cinematicExiting ? " is-exiting" : "")}>
          <div className={"wcl-special-card " + specialPhaseReveal.kind}>
            <p>THE SIX-FIGHTER SPECIAL PHASE</p>
            <h2>{specialPhaseReveal.title}</h2>
            <strong>{specialPhaseReveal.message}</strong>
            <button className="wcl-primary" type="button" onClick={() => fadeCinematic(setSpecialPhaseReveal)}>UNDERSTOOD</button>
          </div>
        </div>
      )}
      {showCoinRewardReveal && (
        <div className="wcl-cinematic-overlay wcl-coin-reward-overlay" role="dialog" aria-modal="true" aria-labelledby="wcl-coin-reward-title">
          <section className="wcl-coin-reward-card">
            <span className="wcl-coin-reward-symbol">◉</span>
            <p>TOURNAMENT PLACEMENT REWARD</p>
            <h2 id="wcl-coin-reward-title">COINS RECEIVED!</h2>
            <strong>+{Number(tournament.playerReward || 0).toLocaleString()}</strong>
            <span>COINS AUTOMATICALLY ADDED TO YOUR WALLET</span>
            <button type="button" className="wcl-primary" onClick={() => setShowCoinRewardReveal(false)}>CONTINUE ▶</button>
          </section>
        </div>
      )}
      {showYoruichiInvite && !showYoruichiDialogue && (
        <div className="wcl-cinematic-overlay wcl-yoruichi-invite-overlay" role="dialog" aria-modal="true" aria-labelledby="wcl-yoruichi-invite-title">
          <section className="wcl-yoruichi-invite-card">
            <span className="wcl-yoruichi-lightning">✦</span>
            <p>YOUR CHAMPIONSHIP HAS ATTRACTED ATTENTION</p>
            <img src={imageFor(fighterFor("yoruichi"))} alt="Yoruichi" />
            <h2 id="wcl-yoruichi-invite-title">A SECRET CHALLENGER APPEARS</h2>
            <strong>Yoruichi has noticed your victory.</strong>
            <p>You've earned the right to challenge her in a special battle. Are you quick enough to keep that crown?</p>
            <button type="button" className="wcl-primary" onClick={() => setShowYoruichiDialogue(true)}>VIEW HER CHALLENGE ▶</button>
            <button type="button" className="wcl-secondary" onClick={() => setShowYoruichiInvite(false)}>MAYBE LATER</button>
          </section>
        </div>
      )}
      {showYoruichiDialogue && (
        <div className="wcl-cinematic-overlay wcl-yoruichi-dialogue-overlay" role="dialog" aria-modal="true" aria-labelledby="wcl-yoruichi-dialogue-title">
          <section className="wcl-yoruichi-dialogue-card">
            <div className="wcl-yoruichi-dialogue-art"><img src={imageFor(fighterFor("yoruichi"))} alt="Yoruichi" /></div>
            <p>YORUICHI · THE FLASH</p>
            <h2 id="wcl-yoruichi-dialogue-title">"Heh. So you're the one who took the top spot?"</h2>
            <blockquote>"Not bad. But don't let that little trophy go to your head. Let's see if you can keep up with me."</blockquote>
            <span className="wcl-yoruichi-dramatic-line">THE AIR CRACKLES · A FLASH OF LIGHTNING</span>
            <button type="button" className="wcl-primary" onClick={() => {
              setShowYoruichiDialogue(false);
              setShowYoruichiInvite(false);
              navigate("/battle", { state: {
                gameMode: "quick", playerId: player.id, opponentId: "yoruichi",
                difficulty: "Hard", opponentDifficulty: "Hard", leaderboardYoruichiChallenge: true,
              }});
            }}>ACCEPT THE CHALLENGE ▶</button>
            <button type="button" className="wcl-secondary" onClick={() => setShowYoruichiDialogue(false)}>NOT YET</button>
          </section>
        </div>
      )}
      {finalResultsReveal && (
        <div key={"final-results-stage-" + finalResultsReveal.stage} className={"wcl-cinematic-overlay wcl-final-results-overlay" + (cinematicExiting ? " is-exiting" : "")}>
          <div className="wcl-final-results-card">
            <p>THE LEAGUE HAS ENDED</p>
            {finalResultsReveal.stage === 0 ? (
              <>
                <h2>FINAL PLACEMENTS</h2>
                <div className="wcl-lower-placements">
                  {finalResultsReveal.lowerPlacements.map((fighter, index) => (
                    <div className="wcl-lower-placement" style={{ "--reveal-index": index }} key={fighter.id}>
                      <span>#{standings.findIndex((entry) => entry.id === fighter.id) + 1}</span>
                      <img src={imageFor(fighterFor(fighter.id))} alt="" />
                      <strong>{fighter.name}</strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <span className="wcl-podium-place">{finalResultsReveal.stage === 1 ? "3RD PLACE" : finalResultsReveal.stage === 2 ? "2ND PLACE" : "1ST PLACE"}</span>
                <h2 className="wcl-podium-title">{finalResultsReveal.stage === 3 ? "THE CHAMPION" : "THE PODIUM"}</h2>
                {(() => {
                  const fighter = finalResultsReveal.podium[finalResultsReveal.stage - 1];
                  return fighter ? <div className={"wcl-podium-winner place-" + finalResultsReveal.stage}>
                    <img src={imageFor(fighterFor(fighter.id))} alt="" />
                    <strong>{fighter.name}</strong>
                    <span>{fighter.points} POINTS</span>
                  </div> : null;
                })()}
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
