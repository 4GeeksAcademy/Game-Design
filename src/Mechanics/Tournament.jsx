import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { roster } from "./Main Page/CharacterSelection.jsx";
import { getUnlockedCharacters, addCoins, unlockCharacter } from "./Currency.js";
import { createWatchBattle, nextWatchAction } from "./WatchBattle.js";
import { getCharacterImage } from "./SkinManager.js";
import { unlockAchievement } from "./Main Page/Achievements.js";
import { playGameSound, playUISound } from "../audio/audioManager.js";
import TournamentCpuMatch from "./TournamentCpuMatch.jsx";
import "./Tournament.css";

const REWARDS = {
  8: { 1: 100000, 2: 50000, 3: 25000 },
  4: { 1: 50000, 2: 25000, 3: 12500 },
};
const getRewardAmount = (size, place) => REWARDS[size]?.[place] || 0;
const fighterName = (fighter) => fighter?.data?.name || fighter?.name || "Unknown Fighter";
const fighterImage = (fighter) => fighter ? getCharacterImage(fighter.id, fighter.image ?? fighter.data?.image) : "";
function getTournamentUsername(tournament) {
  let savedUsername = "";
  try {
    savedUsername = typeof window !== "undefined"
      ? (window.localStorage.getItem("wildCardsUsername") || "")
      : "";
  } catch {
    savedUsername = "";
  }
  return String(
    tournament?.username ||
    tournament?.player?.username ||
    tournament?.player?.userName ||
    savedUsername ||
    "PLAYER 1"
  ).trim().replace(/^@/, "") || "PLAYER 1";
}
const getRoundLabel = (size, index) => (
  (size === 4 ? ["SEMIFINALS", "FINAL"] : ["QUARTERFINALS", "SEMIFINALS", "FINAL"])[index] || "CHAMPIONSHIP"
);
const copyRounds = (rounds) => rounds.map((round) => round.map((match) => ({
  ...match,
  fighters: [...match.fighters],
})));

function simulateCpuMatch(one, two) {
  const toBot = (fighter) => ({
    ...(fighter.data || fighter),
    image: fighter.image,
    rosterId: fighter.id,
  });
  const battle = createWatchBattle(
    toBot(one),
    toBot(two),
    one.tournamentDifficulty || "Normal",
    two.tournamentDifficulty || "Normal",
  );
  let steps = 0;

  while (!battle.finished && steps < 3000) {
    nextWatchAction(battle);
    steps += 1;
  }

  if (!battle.finished) {
    const [first, second] = battle.fighters;
    battle.winner = first.health >= second.health ? first.name : second.name;
  }

  if (battle.winner) {
    return battle.winner === battle.fighters[0].name ? one : two;
  }
  return battle.fighters[0].health >= battle.fighters[1].health ? one : two;
}



function resolveCpuWinner(one, two) {
  if (!one) return two || null;
  if (!two) return one || null;
  try {
    return simulateCpuMatch(one, two) || one;
  } catch (error) {
    console.error("[Wild Cards Tournament] Placement simulation failed; using a stable fallback:", error);
    return one;
  }
}

function makeTournament(size, player) {
  // CPU slots stay empty until START TOURNAMENT is pressed.
  // The player is fixed in the left slot of the opening match.
  const participants = [player, ...Array(size - 1).fill(null)];
  const rounds = [];
  let matchCount = size / 2;
  let roundNumber = 1;

  while (matchCount >= 1) {
    rounds.push(Array.from({ length: matchCount }, (_, index) => ({
      id: "round-" + roundNumber + "-match-" + (index + 1),
      fighters: roundNumber === 1
        ? [participants[index * 2], participants[index * 2 + 1]]
        : [null, null],
      winner: null,
      isPlayerMatch: roundNumber === 1 && (
        participants[index * 2]?.id === player.id ||
        participants[index * 2 + 1]?.id === player.id
      ),
    })));
    matchCount /= 2;
    roundNumber += 1;
  }

  return {
    id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7),
    size,
    player,
    participants,
    rounds,
    currentRound: 0,
    displayRoundIndex: 0,
    lastTransitionRoundIndex: -1,
    started: false,
    playerEliminated: false,
    complete: false,
    rewardClaimed: false,
    placementOpportunity: null,
    placementResults: null,
    forcedPlacement: null,
  };
}

function simulateRound(round) {
  round.forEach((match) => {
    if (!match.winner && match.fighters[0] && match.fighters[1]) {
      match.winner = simulateCpuMatch(match.fighters[0], match.fighters[1]);
    }
  });
}

function getPlaceLabel(place) {
  const suffix = place === 1 ? "ST" : place === 2 ? "ND" : place === 3 ? "RD" : "TH";
  return `${place}${suffix} PLACE`;
}

// Resolve placement matches once when the elimination board is revealed. Reuse
// those results later so the podium cannot contradict the reveal animation.
function shouldPresentEliminationList(size, completedRoundIndex) {
  return size === 8
    ? completedRoundIndex === 0 || completedRoundIndex === 1
    : completedRoundIndex === 0;
}

function getEliminationRankings(tournament, completedRoundIndex) {
  const rounds = tournament.rounds || [];
  const placementResults = { ...(tournament.placementResults || {}) };
  const entries = [];
  const semifinalRoundIndex = rounds.length - 2;

  // Quarterfinal eliminations get their own checkpoint before semifinals begin.
  if (tournament.size === 8 && completedRoundIndex === 0) {
    const quarterfinalLosers = (rounds[0] || [])
      .map((match) => (match.fighters || []).find(
        (fighter) => fighter && fighter.id !== match.winner?.id,
      ))
      .filter(Boolean);
    const quarterPairs = [
      quarterfinalLosers.slice(0, 2),
      quarterfinalLosers.slice(2, 4),
    ];
    const consolationWinners = quarterPairs.map((pair, index) =>
      placementResults.consolationWinners?.[index] ||
      resolveCpuWinner(pair[0], pair[1])
    );
    const consolationLosers = quarterPairs.map((pair, index) =>
      pair.find((fighter) => fighter.id !== consolationWinners[index]?.id) || null
    );

    if (
      quarterfinalLosers.length === 4 &&
      consolationWinners.every(Boolean) &&
      consolationLosers.every(Boolean)
    ) {
      const fifthPlaceWinner = placementResults.fifthPlaceWinner ||
        resolveCpuWinner(consolationWinners[0], consolationWinners[1]);
      const seventhPlaceWinner = placementResults.seventhPlaceWinner ||
        resolveCpuWinner(consolationLosers[0], consolationLosers[1]);
      const sixthPlace = consolationWinners.find((fighter) => fighter.id !== fifthPlaceWinner?.id);
      const eighthPlace = consolationLosers.find((fighter) => fighter.id !== seventhPlaceWinner?.id);

      if (fifthPlaceWinner && seventhPlaceWinner && sixthPlace && eighthPlace) {
        placementResults.consolationWinners = consolationWinners;
        placementResults.fifthPlaceWinner = fifthPlaceWinner;
        placementResults.seventhPlaceWinner = seventhPlaceWinner;
        entries.push(
          { fighter: eighthPlace, place: 8, rankLabel: getPlaceLabel(8), detail: "FINAL TOURNAMENT POSITION" },
          { fighter: seventhPlaceWinner, place: 7, rankLabel: getPlaceLabel(7), detail: "FINAL TOURNAMENT POSITION" },
          { fighter: sixthPlace, place: 6, rankLabel: getPlaceLabel(6), detail: "FINAL TOURNAMENT POSITION" },
          { fighter: fifthPlaceWinner, place: 5, rankLabel: getPlaceLabel(5), detail: "FINAL TOURNAMENT POSITION" },
        );
      }
    }

    // This still guarantees a useful recap if a consolation matchup is incomplete.
    if (!entries.length) {
      quarterfinalLosers.forEach((fighter) => entries.push({
        fighter,
        place: null,
        rankLabel: "5TH–8TH",
        detail: "QUARTERFINAL ELIMINATION",
      }));
    }

    return { entries, placementResults };
  }

  // The semifinal checkpoint only ranks the two fighters who lost their semifinals.
  if (completedRoundIndex !== semifinalRoundIndex) {
    return { entries, placementResults };
  }

  const semifinalRound = rounds[semifinalRoundIndex] || [];
  const semifinalLosers = semifinalRound
    .filter((match) => match.winner)
    .map((match) => (match.fighters || []).find(
      (fighter) => fighter && fighter.id !== match.winner.id,
    ))
    .filter(Boolean);
  const bronzePending = tournament.placementOpportunity?.type === "bronze" &&
    !placementResults.bronzeWinner;

  if (bronzePending) {
    semifinalLosers.forEach((fighter) => entries.push({
      fighter,
      place: null,
      rankLabel: "3RD / 4TH",
      detail: "BRONZE-MEDAL MATCH PENDING",
      pending: true,
    }));
  } else if (semifinalLosers.length === 2) {
    const bronzeWinner = placementResults.bronzeWinner ||
      resolveCpuWinner(semifinalLosers[0], semifinalLosers[1]);
    const bronzeLoser = semifinalLosers.find((fighter) => fighter.id !== bronzeWinner?.id);

    if (bronzeWinner && bronzeLoser) {
      placementResults.bronzeWinner = bronzeWinner;
      entries.push(
        { fighter: bronzeLoser, place: 4, rankLabel: getPlaceLabel(4), detail: "FINAL TOURNAMENT POSITION" },
        { fighter: bronzeWinner, place: 3, rankLabel: getPlaceLabel(3), detail: "FINAL TOURNAMENT POSITION" },
      );
    }
  } else {
    semifinalLosers.forEach((fighter) => entries.push({
      fighter,
      place: null,
      rankLabel: "3RD / 4TH",
      detail: "SEMIFINAL ELIMINATION",
    }));
  }

  return {
    entries,
    placementResults,
  };
}


function getTournamentFinalStandings(tournament) {
  const standings = [];
  const seen = new Set();
  const semifinalRoundIndex = tournament.rounds.length - 2;

  if (tournament.size === 8) {
    const quarterfinals = getEliminationRankings(tournament, 0);
    quarterfinals.entries.forEach((entry) => {
      if (!seen.has(entry.fighter.id)) {
        seen.add(entry.fighter.id);
        standings.push({
          ...entry,
          position: entry.place ? String(entry.place) : "5–8",
          status: entry.pending ? "PENDING" : "ELIMINATED",
          sortPlace: entry.place || 8.5,
        });
      }
    });
  }

  const semifinals = getEliminationRankings(tournament, semifinalRoundIndex);
  semifinals.entries.forEach((entry) => {
    if (!seen.has(entry.fighter.id)) {
      seen.add(entry.fighter.id);
      standings.push({
        ...entry,
        position: entry.place ? String(entry.place) : "3–4",
        status: entry.pending ? "PENDING" : "ELIMINATED",
        sortPlace: entry.place || 3.5,
      });
    }
  });

  const finalMatch = tournament.rounds[tournament.rounds.length - 1]?.[0];
  if (finalMatch) {
    const finalists = finalMatch.fighters || [];
    const champion = finalMatch.winner;
    const runnerUp = champion
      ? finalists.find((fighter) => fighter && fighter.id !== champion.id)
      : null;

    if (champion && !seen.has(champion.id)) {
      seen.add(champion.id);
      standings.push({
        fighter: champion,
        place: 1,
        position: "1",
        rankLabel: getPlaceLabel(1),
        detail: "TOURNAMENT CHAMPION",
        status: "CHAMPION",
        sortPlace: 1,
      });
    }

    if (runnerUp && !seen.has(runnerUp.id)) {
      seen.add(runnerUp.id);
      standings.push({
        fighter: runnerUp,
        place: 2,
        position: "2",
        rankLabel: getPlaceLabel(2),
        detail: "TOURNAMENT RUNNER-UP",
        status: "RUNNER-UP",
        sortPlace: 2,
      });
    }

    if (!champion) {
      finalists.forEach((fighter, index) => {
        if (fighter && !seen.has(fighter.id)) {
          seen.add(fighter.id);
          standings.push({
            fighter,
            place: index + 1,
            position: "1–2",
            rankLabel: "1ST / 2ND",
            detail: "FINALIST · CHAMPIONSHIP PENDING",
            status: "FINALIST",
            sortPlace: index + 1,
          });
        }
      });
    }
  }

  return standings.sort((a, b) => a.sortPlace - b.sortPlace);
}

function buildPlacements(tournament) {
  const rounds = tournament.rounds;
  const finalMatch = rounds[rounds.length - 1][0];
  const champion = finalMatch.winner;
  const runnerUp = finalMatch.fighters.find((fighter) => fighter.id !== champion.id);
  const semifinalRound = rounds[rounds.length - 2];
  const semifinalLosers = semifinalRound
    .map((match) => match.fighters.find((fighter) => fighter.id !== match.winner.id))
    .filter(Boolean);

  const bronzeWinner =
    tournament.placementResults?.bronzeWinner ||
    resolveCpuWinner(semifinalLosers[0], semifinalLosers[1]);
  const bronzeLoser = semifinalLosers.find((fighter) => fighter.id !== bronzeWinner.id);
  tournament.thirdPlaceMatch = {
    fighters: semifinalLosers,
    winner: bronzeWinner,
  };

  if (tournament.size === 4) {
    const placements = [champion, runnerUp, bronzeWinner, bronzeLoser];
    const bronzeOpponent = semifinalLosers.find((fighter) => fighter.id !== tournament.player.id);
    if (tournament.forcedPlacement === 3) {
      placements[2] = tournament.player;
      placements[3] = bronzeOpponent;
    } else if (tournament.forcedPlacement === 4) {
      placements[2] = bronzeOpponent;
      placements[3] = tournament.player;
    }
    return placements;
  }

  const quarterfinalLosers = rounds[0]
    .map((match) => match.fighters.find((fighter) => fighter.id !== match.winner.id))
    .filter(Boolean);
  const quarterPairs = [
    quarterfinalLosers.slice(0, 2),
    quarterfinalLosers.slice(2, 4),
  ];
  const consolationWinners = quarterPairs.map((pair, index) =>
    tournament.placementResults?.consolationWinners?.[index] ||
    resolveCpuWinner(pair[0], pair[1]),
  );
  const consolationLosers = quarterPairs.map((pair, index) =>
    pair.find((fighter) => fighter.id !== consolationWinners[index].id),
  );
  const fifthPlaceWinner = tournament.placementResults?.fifthPlaceWinner ||
    resolveCpuWinner(consolationWinners[0], consolationWinners[1]);
  const seventhPlaceWinner = tournament.placementResults?.seventhPlaceWinner ||
    resolveCpuWinner(consolationLosers[0], consolationLosers[1]);
  const sixthPlace = consolationWinners.find((fighter) => fighter.id !== fifthPlaceWinner.id);
  const eighthPlace = consolationLosers.find((fighter) => fighter.id !== seventhPlaceWinner.id);

  const placements = [
    champion,
    runnerUp,
    bronzeWinner,
    bronzeLoser,
    fifthPlaceWinner,
    sixthPlace,
    seventhPlaceWinner,
    eighthPlace,
  ];

  if (tournament.forcedPlacement === 3) {
    placements[2] = tournament.player;
    placements[3] = semifinalLosers.find((fighter) => fighter.id !== tournament.player.id);
  } else if (tournament.forcedPlacement === 4) {
    placements[2] = semifinalLosers.find((fighter) => fighter.id !== tournament.player.id);
    placements[3] = tournament.player;
  } else if (tournament.forcedPlacement === 8) {
    const previousPlayerPlace = placements.findIndex(
      (fighter) => fighter?.id === tournament.player.id,
    );
    if (previousPlayerPlace >= 0) {
      placements[previousPlayerPlace] = placements[7];
      placements[7] = tournament.player;
    }
  }

  return placements;
}
function finishTournamentDraft(tournament) {
  const finalMatch = tournament.rounds[tournament.rounds.length - 1][0];
  if (!finalMatch.winner && finalMatch.fighters[0] && finalMatch.fighters[1]) {
    finalMatch.winner = simulateCpuMatch(finalMatch.fighters[0], finalMatch.fighters[1]);
  }
  tournament.complete = true;
  tournament.placements = buildPlacements(tournament);
  tournament.humanPlacement =
    tournament.placements.findIndex((fighter) => fighter.id === tournament.player.id) + 1 ||
    tournament.size;
  return tournament;
}

function completeRemainingMatches(tournament) {
  for (let roundIndex = 0; roundIndex < tournament.rounds.length; roundIndex += 1) {
    const round = tournament.rounds[roundIndex];

    if (roundIndex > 0) {
      const previousWinners = tournament.rounds[roundIndex - 1].map((match) => match.winner);
      round.forEach((match, index) => {
        if (!match.fighters[0] || !match.fighters[1]) {
          match.fighters = [
            previousWinners[index * 2] || null,
            previousWinners[index * 2 + 1] || null,
          ];
          match.isPlayerMatch = match.fighters.some(
            (fighter) => fighter?.id === tournament.player.id,
          );
        }
      });
    }

    if (tournament.playerEliminated) {
      const pendingPlayerMatch = round.find((match) =>
        !match.winner && match.fighters.some((fighter) => fighter?.id === tournament.player.id)
      );
      if (pendingPlayerMatch) {
        pendingPlayerMatch.winner = pendingPlayerMatch.fighters.find(
          (fighter) => fighter.id !== tournament.player.id
        );
      }
    }
    simulateRound(round);
  }

  return finishTournamentDraft(tournament);
}

function TournamentFighter({
  fighter,
  mystery = false,
  player = false,
  eliminated = false,
  winner = false,
  revealing = false,
}) {
  return (
    <div className={[
      "wc-tourney-fighter",
      player ? "player-entry" : "",
      eliminated ? "eliminated" : "",
      winner ? "match-winner" : "",
      revealing ? "is-revealing" : "",
    ].filter(Boolean).join(" ")}>
      <div className={"wc-tourney-portrait" + (mystery ? " is-mystery" : "")}>
        {mystery
          ? <span>?</span>
          : fighter
            ? <img src={fighterImage(fighter)} alt={fighterName(fighter)} />
            : <span>—</span>}
      </div>
      <span className="wc-tourney-fighter-name">
        {mystery ? "UNKNOWN CONTENDER" : fighter ? fighterName(fighter) : "TO BE DECIDED"}
      </span>
      {player && <small>YOU</small>}
      {winner && <small>WINNER</small>}
    </div>
  );
}

function TournamentMatch({
  match,
  matchIndex,
  tournament,
  revealing,
  previewFighters,
  onEnterMatch,
  roundLabel,
}) {
  const playerId = tournament.player.id;
  const first = match.fighters[0];
  const second = match.fighters[1];
  const firstIsPlayer = first?.id === playerId;
  const secondIsPlayer = second?.id === playerId;
  const shownFirst = revealing && !firstIsPlayer ? previewFighters?.[0] || first : first;
  const shownSecond = revealing && !secondIsPlayer ? previewFighters?.[1] || second : second;
  const firstMystery = !shownFirst || (!tournament.started && !revealing && !firstIsPlayer);
  const secondMystery = !shownSecond || (!tournament.started && !revealing && !secondIsPlayer);
  const activePlayerMatch = tournament.started && match.isPlayerMatch && !match.winner;
  const winnerIsFirst = match.winner?.id === first?.id;
  const winnerIsSecond = match.winner?.id === second?.id;

  return (
    <article className={"wc-tourney-match" + (activePlayerMatch ? " is-player-match" : "")}>
      <div className="wc-tourney-match-heading">
        <span>{roundLabel} · MATCH {String(matchIndex + 1).padStart(2, "0")}</span>
        <span>{match.winner ? "COMPLETE" : revealing ? "DRAWING CONTENDERS" : "WINNER ADVANCES"}</span>
      </div>
      <div className="wc-tourney-matchup">
        <TournamentFighter
          fighter={shownFirst}
          mystery={firstMystery}
          player={firstIsPlayer}
          eliminated={Boolean(match.winner && !winnerIsFirst)}
          winner={winnerIsFirst}
          revealing={revealing && !firstIsPlayer}
        />
        <span className="wc-tourney-versus">VS</span>
        <TournamentFighter
          fighter={shownSecond}
          mystery={secondMystery}
          player={secondIsPlayer}
          eliminated={Boolean(match.winner && !winnerIsSecond)}
          winner={winnerIsSecond}
          revealing={revealing && !secondIsPlayer}
        />
      </div>
      <div className={"wc-tourney-advance-fork" + (match.winner ? " is-complete" : "")}>
        <div className="wc-tourney-fork-lines" aria-hidden="true">
          <i className="fork-branch fork-branch-left" />
          <i className="fork-branch fork-branch-right" />
          <i className="fork-bridge" />
          <i className="fork-stem" />
        </div>
        <div className={"wc-tourney-advance-card" + (match.winner ? " has-winner" : "")}>
          {match.winner ? (
            <>
              <img src={fighterImage(match.winner)} alt={fighterName(match.winner)} />
              <div>
                <small className="wc-tourney-advance-card-label">ADVANCES TO NEXT ROUND</small>
                <strong>{fighterName(match.winner)}</strong>
                <small>WINNER · ADVANCING</small>
              </div>
            </>
          ) : (
            <>
              <span className="wc-tourney-advance-card-crown">♛</span>
              <div>
                <small>ADVANCEMENT SLOT</small>
                <strong>WINNER ADVANCES</strong>
              </div>
            </>
          )}
        </div>
      </div>
      {activePlayerMatch && (
        <button className="wc-tourney-fight-button" onClick={() => onEnterMatch(match)}>
          ENTER MATCH <span>▶</span>
        </button>
      )}
    </article>
  );
}

function RoundTransition({ transition, onContinue }) {
  if (!transition) return null;

  return (
    <div className={"wc-round-transition phase-" + transition.phase} role="presentation">
      <section className="wc-round-transition-panel" role="dialog" aria-modal="true" aria-labelledby="wcRoundTransitionTitle">
        {transition.phase === "eliminators" && (
          <>
            <p className="wc-round-transition-kicker">{transition.completedRoundLabel} · FINAL PLACEMENTS</p>
            <h2 id="wcRoundTransitionTitle">ELIMINATED CONTENDERS</h2>
            <p className="wc-round-transition-caption">EVERY ELIMINATED FIGHTER · FINAL TOURNAMENT PLACEMENTS</p>
            <div className="wc-round-eliminators">
              {transition.eliminators.map((entry, index) => (
                <article
                  className={
                    "wc-round-eliminator" +
                    (index <= transition.revealIndex ? " is-visible" : "") +
                    (index === transition.revealIndex ? " is-revealing" : "")
                  }
                  key={entry.fighter.id}
                >
                  <span className="wc-round-eliminator-rank">{entry.rankLabel}</span>
                  <img src={fighterImage(entry.fighter)} alt={fighterName(entry.fighter)} />
                  <div className="wc-round-eliminator-details">
                    <strong>{fighterName(entry.fighter)}</strong>
                    <small>{entry.detail}</small>
                  </div>
                  <span className={"wc-round-eliminator-status" + (entry.pending ? " is-pending" : "")}>
                    {entry.pending ? "PENDING" : "ELIMINATED"}
                  </span>
                  <span className="wc-round-eliminator-ko">K.O.</span>
                </article>
              ))}
            </div>
            <span className="wc-round-transition-progress">PLACEMENTS CONFIRMED · NEXT ROUND READY</span>
          </>
        )}

        {transition.phase === "standings" && (
          <>
            <p className="wc-round-transition-kicker">THE ROAD TO THE CROWN CONTINUES</p>
            <h2 id="wcRoundTransitionTitle">{transition.nextRoundLabel}</h2>
            <p className="wc-round-transition-caption">CURRENT STANDINGS · WINNERS MOVE FORWARD</p>
            <div className="wc-round-standings">
              {transition.standings.map((pair, index) => (
                <article className="wc-round-standing-match" key={index} style={{ "--reveal-order": index, animationDelay: (index * 1.12) + "s" }}>
                  <div className="wc-round-standing-fighter">
                    <img src={fighterImage(pair[0])} alt={fighterName(pair[0])} />
                    <strong>{fighterName(pair[0])}</strong>
                  </div>
                  <span>VS</span>
                  <div className="wc-round-standing-fighter">
                    <img src={fighterImage(pair[1])} alt={fighterName(pair[1])} />
                    <strong>{fighterName(pair[1])}</strong>
                  </div>
                  <div className="wc-round-standing-fork" aria-hidden="true">
                    <i /><i /><i />
                  </div>
                </article>
              ))}
            </div>
            <span className="wc-round-transition-progress">FINALISTS LOCKED IN</span>
          </>
        )}

        {transition.phase === "ready" && (
          <div className="wc-round-ready">
            <span className="wc-round-ready-emblem">♛</span>
            <p className="wc-round-transition-kicker">THE BRACKET IS SET</p>
            <h2 id="wcRoundTransitionTitle">LET'S START!</h2>
            <p className="wc-round-transition-caption">{transition.nextRoundLabel} AWAIT</p>
            <button type="button" onClick={onContinue}>ENTER THE NEXT ROUND <span>▶</span></button>
          </div>
        )}
      </section>
    </div>
  );
}

function TournamentFinalStandings({ tournament }) {
  const standings = getTournamentFinalStandings(tournament);

  return (
    <aside className="wc-tourney-finals-standings" aria-label="Current tournament standings">
      <header className="wc-tourney-finals-standings-header">
        <span>CHAMPIONSHIP TABLE</span>
        <h3>CURRENT STANDINGS</h3>
        <small>{tournament.size} CONTENDERS · FINAL ROUND</small>
      </header>
      <ol className="wc-tourney-finals-standings-list">
        {standings.map((entry) => (
          <li className={"wc-tourney-finals-standing" + (entry.status === "FINALIST" ? " is-finalist" : "")} key={entry.fighter.id}>
            <span className="wc-tourney-finals-standing-place">{entry.position}</span>
            <img src={fighterImage(entry.fighter)} alt={fighterName(entry.fighter)} />
            <span className="wc-tourney-finals-standing-copy">
              <strong>{fighterName(entry.fighter)}</strong>
              <small>{entry.status}</small>
              {entry.fighter.id !== tournament.player.id && (
                <small className={"wc-tourney-ai-difficulty is-" + (entry.fighter.tournamentDifficulty || "Normal").toLowerCase()}>
                  AI · {entry.fighter.tournamentDifficulty || "Normal"}
                </small>
              )}
            </span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function TournamentStartPrompt({
  tournament,
  drawParticipants,
  revealPreview,
  drawComplete,
  revealing,
  onDraw,
  onStart,
  onExit,
}) {
  const firstOpponent = drawParticipants?.find(
    (fighter) => fighter && fighter.id !== tournament.player.id,
  );
  const shownParticipants = revealing
    ? (revealPreview || [tournament.player])
    : (drawParticipants || [tournament.player]);

  return (
    <div className="wc-tourney-start-backdrop">
      <section className="wc-tourney-start-dialog wc-tourney-draw-dialog" role="dialog" aria-modal="true" aria-labelledby="wcTourneyStartTitle">
        <p className="wc-tourney-start-kicker">WILD CARDS · GRAND CHAMPIONSHIP</p>
        <h2 id="wcTourneyStartTitle">
          {revealing ? "THE CONTENDERS ARE BEING DRAWN" : drawComplete ? "THE FIELD IS SET" : "READY FOR THE DRAW?"}
        </h2>
        <p className="wc-tourney-start-copy">
          {revealing
            ? "The tournament roster is being revealed. Your opening opponent will be announced below."
            : drawComplete
              ? "Your tournament roster is locked in. Here is the fighter standing across from you in the opening round."
              : "Draw the remaining contenders to reveal the full tournament field and your first opponent."}
        </p>

        <div className="wc-tourney-start-preview-heading">
          <span>TOURNAMENT CONTENDERS</span>
          <strong>{tournament.size} FIGHTERS</strong>
        </div>

        <ol className="wc-tourney-contender-list">
          {shownParticipants.map((fighter, index) => {
            const isPlayer = fighter.id === tournament.player.id;
            const isFirstOpponent = drawComplete && fighter.id === firstOpponent?.id;
            return (
              <li
                className={
                  "wc-tourney-contender-row" +
                  (isPlayer ? " is-player" : "") +
                  (isFirstOpponent ? " is-first-opponent" : "") +
                  (revealing ? " is-revealing" : "")
                }
                key={fighter.id}
                style={{ "--reveal-order": index }}
              >
                <span className="wc-tourney-contender-number">{String(index + 1).padStart(2, "0")}</span>
                <img src={fighterImage(fighter)} alt={fighterName(fighter)} />
                <strong>{fighterName(fighter)}</strong>
                <small>{isPlayer ? "YOU" : isFirstOpponent ? "FIRST OPPONENT" : "CONTENDER"}</small>
              </li>
            );
          })}
          {!drawParticipants && Array.from({ length: tournament.size - 1 }, (_, index) => (
            <li className="wc-tourney-contender-row is-unknown" key={"unknown-" + index}>
              <span className="wc-tourney-contender-number">{String(index + 2).padStart(2, "0")}</span>
              <span className="wc-tourney-contender-question">?</span>
              <strong>UNKNOWN CONTENDER</strong>
              <small>AWAITING DRAW</small>
            </li>
          ))}
        </ol>

        {drawComplete && firstOpponent && (
          <section className="wc-tourney-first-opponent" aria-label="Your first opponent">
            <span>YOUR FIRST ROUND OPPONENT</span>
            <div>
              <img src={fighterImage(firstOpponent)} alt={fighterName(firstOpponent)} />
              <strong>{fighterName(firstOpponent)}</strong>
            </div>
            <small>YOU WILL FACE THIS FIGHTER IN THE OPENING ROUND</small>
          </section>
        )}

        <div className="wc-tourney-start-footer">
          <span>{revealing ? "DRAWING CONTENDERS…" : drawComplete ? "THE OPENING MATCH IS READY" : "ONE CHAMPION WILL CLAIM THE CROWN"}</span>
          <button type="button" onClick={drawComplete ? onStart : onDraw} disabled={revealing}>
            {revealing
              ? <><i className="wc-tourney-start-spinner" /> DRAWING THE FIELD…</>
              : drawComplete
                ? <>START TOURNAMENT <span>▶</span></>
                : <>DRAW CONTENDERS <span>▶</span></>}
          </button>
          <button type="button" className="wc-tourney-start-cancel" onClick={onExit} disabled={revealing}>
            ← BACK TO MENU
          </button>
        </div>
      </section>
    </div>
  );
}

function TournamentPlacementList({ placements }) {
  const rankedFighters = (placements || []).slice(3);

  return (
    <aside className="wc-tourney-placement-list">
      <header>
        <span>FINAL RANKINGS</span>
        <strong>THE REST OF THE FIELD</strong>
      </header>
      <div className="wc-tourney-placement-entries">
        {rankedFighters.map((fighter, index) => {
          const rank = index + 4;
          const suffix = rank === 4 ? "TH" : "TH";
          return (
            <article className="wc-tourney-placement-entry" key={fighter?.id || rank}>
              <span className="wc-tourney-placement-rank">{rank}{suffix}</span>
              <div className="wc-tourney-placement-image">
                {fighter
                  ? <img src={fighterImage(fighter)} alt={fighterName(fighter)} />
                  : <span>?</span>}
              </div>
              <div className="wc-tourney-placement-name">
                <strong>{fighter ? fighterName(fighter) : "UNKNOWN FIGHTER"}</strong>
                <small>{rank === 4 ? "FOURTH PLACE" : "TOURNAMENT FINISH"}</small>
                {fighter && fighter.id !== "player" && fighter.tournamentDifficulty && (
                  <small className={"wc-tourney-ai-difficulty is-" + fighter.tournamentDifficulty.toLowerCase()}>
                    AI · {fighter.tournamentDifficulty}
                  </small>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </aside>
  );
}

function Podium({ placements, showRewards = false, size = 8 }) {
  const podiumOrder = [2, 1, 3];
  return (
    <div className="wc-podium">
      {podiumOrder.map((rank) => {
        const fighter = placements?.[rank - 1];
        return (
          <article className={"wc-podium-place place-" + rank} key={rank}>
            <div className="wc-podium-rank">
              {rank === 1 ? "♛" : rank === 2 ? "Ⅱ" : "Ⅲ"}
            </div>
            {fighter
              ? <img src={fighterImage(fighter)} alt={fighterName(fighter)} />
              : <div className="wc-podium-empty">?</div>}
            <strong>{fighter ? fighterName(fighter) : (rank === 1 ? "THE CHAMPION" : rank === 2 ? "RUNNER-UP" : "THIRD PLACE")}</strong>
            <span>{rank === 1 ? "CHAMPION" : rank + (rank === 2 ? "ND" : "RD") + " PLACE"}</span>
            {showRewards && (
              <b className="wc-podium-prize">
                {getRewardAmount(size, rank).toLocaleString()}
                <small>COINS</small>
              </b>
            )}
            {showRewards && rank === 1 && (
              <i className="wc-podium-bonus">+ FUTURE FIGHTER</i>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default function Tournament() {
  const navigate = useNavigate();
  const location = useLocation();
  const [size, setSize] = useState(4);
  const [showFormatPicker, setShowFormatPicker] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [tournament, setTournament] = useState(location.state?.tournament || location.state?.bracketBakugoTournament || null);
  const [revealing, setRevealing] = useState(false);
  const [revealPreview, setRevealPreview] = useState(null);
  const [drawParticipants, setDrawParticipants] = useState(null);
  const [drawComplete, setDrawComplete] = useState(false);
  const [showResults, setShowResults] = useState(Boolean(location.state?.showResults));
  const [showBakugoInvite, setShowBakugoInvite] = useState(false);
  const [showBakugoDialogue, setShowBakugoDialogue] = useState(false);
  const [bakugoChallengeMessage, setBakugoChallengeMessage] = useState(location.state?.bakugoChallengeMessage || "");
  const [showEliminationScreen, setShowEliminationScreen] = useState(false);
  const [showEliminationPopup, setShowEliminationPopup] = useState(false);
  const [activeCpuMatch, setActiveCpuMatch] = useState(null);
  const [spectating, setSpectating] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [roundTransition, setRoundTransition] = useState(null);
  const processedMatch = useRef(null);
  const activeCpuResolveRef = useRef(null);
  const skipCpuQueueRef = useRef(false);
  const revealIntervalRef = useRef(null);
  const celebrationPlayedRef = useRef("");
  const roundTransitionResolveRef = useRef(null);
  const unlockedIds = getUnlockedCharacters();
  const unlockedKey = unlockedIds.join("|");
  const available = useMemo(
    () => roster.filter((fighter) => unlockedIds.includes(fighter.id)),
    [unlockedKey],
  );
  const cpuPool = useMemo(
    () => roster.filter((fighter) =>
      (!fighter.isFestivalSecret || unlockedIds.includes(fighter.id)) &&
      (!fighter.isSecretUnlock || unlockedIds.includes(fighter.id))
    ),
    [unlockedKey],
  );
  const selectedFighter = available.find((fighter) => fighter.id === selectedId) || available[0];

  function publishTournament(next) {
    setTournament({
      ...next,
      rounds: copyRounds(next.rounds),
    });
  }

  async function presentRoundTransition(completedRound, nextRound, nextRoundIndex, bracketSize, sourceTournament, completedRoundIndex) {
    let ranking = {
      entries: [],
      placementResults: { ...(sourceTournament.placementResults || {}) },
    };

    try {
      ranking = getEliminationRankings(sourceTournament, completedRoundIndex);
    } catch (error) {
      console.error("[Wild Cards Tournament] Could not calculate exact elimination places:", error);
    }

    const standings = (nextRound || []).map((match) => [...(match.fighters || [])]);
    const fallbackEliminators = (completedRound || [])
      .map((match) => ({
        fighter: (match.fighters || []).find(
          (fighter) => fighter && fighter.id !== match.winner?.id,
        ),
        place: null,
        rankLabel: "ELIMINATED",
        detail: "FINAL TOURNAMENT POSITION",
      }))
      .filter((entry) => entry.fighter);
    const eliminators = ranking.entries?.length ? ranking.entries : fallbackEliminators;

    sourceTournament.placementResults = ranking.placementResults || sourceTournament.placementResults || {};

    if (!standings.length || !eliminators.length) {
      console.warn("[Wild Cards Tournament] The round transition had no complete matchup or elimination data.");
      return;
    }

    // Keep the completed round visible long enough for each winner's fork to draw.
    sourceTournament.displayRoundIndex = completedRoundIndex;
    publishTournament(sourceTournament);
    await new Promise((resolve) => window.setTimeout(resolve, 1500));
    if (skipCpuQueueRef.current) return;

    setRoundTransition({
      phase: "eliminators",
      revealIndex: 0,
      completedRoundLabel: bracketSize === 8 && completedRoundIndex === 0
        ? "QUARTERFINALS COMPLETE"
        : "SEMIFINALS COMPLETE",
      nextRoundLabel: getRoundLabel(bracketSize, nextRoundIndex),
      eliminators,
      standings,
    });

    return new Promise((resolve) => {
      roundTransitionResolveRef.current = resolve;
    });
  }
  function continueRoundTransition() {
    setRoundTransition(null);
    playUISound("confirm");
    const resolve = roundTransitionResolveRef.current;
    roundTransitionResolveRef.current = null;
    resolve?.();
  }

  useEffect(() => {
    if (!roundTransition || roundTransition.phase === "ready") return undefined;

    if (roundTransition.phase === "eliminators") {
      const lastEntry = roundTransition.revealIndex >= roundTransition.eliminators.length - 1;
      const timer = window.setTimeout(() => {
        setRoundTransition((current) => {
          if (!current || current.phase !== "eliminators") return current;
          return lastEntry
            ? { ...current, phase: "standings" }
            : { ...current, revealIndex: current.revealIndex + 1 };
        });
      }, lastEntry ? 1750 : 1450);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(() => {
      setRoundTransition((current) => current ? { ...current, phase: "ready" } : current);
      playUISound("click");
    }, 4800);

    return () => window.clearTimeout(timer);
  }, [roundTransition?.phase, roundTransition?.revealIndex]);

  function completeTournament(next) {
    const finished = next?.complete && Array.isArray(next.placements)
      ? next
      : finishTournamentDraft(next);
    setTournament(finished);
    setShowEliminationScreen(false);
    setShowResults(true);
    setSpectating(false);
    setRoundTransition(null);
    setActiveCpuMatch(null);
    skipCpuQueueRef.current = true;
    navigate("/tournament", {
      replace: true,
      state: { tournament: finished, showResults: true },
    });
  }

  async function playCpuRound(round, roundIndex, playerId) {
    const pending = round.filter((match) =>
      !match.winner &&
      match.fighters[0] &&
      match.fighters[1] &&
      !match.fighters.some((fighter) => fighter.id === playerId)
    );

    for (let index = 0; index < pending.length; index += 1) {
      if (skipCpuQueueRef.current) return false;
      const match = pending[index];
      const winner = await new Promise((finishMatch) => {
        activeCpuResolveRef.current = finishMatch;
        setActiveCpuMatch({
          match,
          roundIndex,
          matchNumber: index + 1,
          totalMatches: pending.length,
        });
      });

      if (skipCpuQueueRef.current) return false;

      match.winner = winner || simulateCpuMatch(match.fighters[0], match.fighters[1]);
      setTournament((current) => current ? {
        ...current,
        rounds: copyRounds(current.rounds).map((items, itemRoundIndex) =>
          itemRoundIndex === roundIndex
            ? items.map((item) => item.id === match.id ? { ...item, winner: match.winner } : item)
            : items
        ),
      } : current);
      setActiveCpuMatch(null);
      await new Promise((done) => window.setTimeout(done, 260));
    }

    return true;
  }

  async function finishRemainingCpuRounds(draft, startRoundIndex, forcedPlacement = null) {
    if (forcedPlacement) draft.forcedPlacement = forcedPlacement;
    setShowEliminationScreen(false);
    setSpectating(true);
    skipCpuQueueRef.current = false;

    for (let roundIndex = startRoundIndex; roundIndex < draft.rounds.length; roundIndex += 1) {
      const round = draft.rounds[roundIndex];

      if (roundIndex > 0) {
        const previousWinners = draft.rounds[roundIndex - 1].map((match) => match.winner);
        round.forEach((match, index) => {
          if (!match.fighters[0] || !match.fighters[1]) {
            match.fighters = [
              previousWinners[index * 2] || null,
              previousWinners[index * 2 + 1] || null,
            ];
          }
          match.isPlayerMatch = false;
        });
      }

      draft.currentRound = roundIndex;
      draft.displayRoundIndex = roundIndex;
      publishTournament(draft);

      const completed = await playCpuRound(round, roundIndex, draft.player.id);
      if (!completed || skipCpuQueueRef.current) {
        setSpectating(false);
        return;
      }

      publishTournament(draft);

      const nextRoundIndex = roundIndex + 1;
      if (
        nextRoundIndex < draft.rounds.length &&
        round.every((match) => Boolean(match.winner)) &&
        shouldPresentEliminationList(draft.size, roundIndex) &&
        draft.lastTransitionRoundIndex !== roundIndex
      ) {
        const nextRound = draft.rounds[nextRoundIndex];
        const winners = round.map((match) => match.winner);
        nextRound.forEach((match, index) => {
          if (!match.fighters[0] || !match.fighters[1]) {
            match.fighters = [
              winners[index * 2] || null,
              winners[index * 2 + 1] || null,
            ];
          }
          match.isPlayerMatch = false;
        });

        draft.lastTransitionRoundIndex = roundIndex;
        publishTournament(draft);
        await presentRoundTransition(
          round,
          nextRound,
          nextRoundIndex,
          draft.size,
          draft,
          roundIndex,
        );
        if (skipCpuQueueRef.current) {
          setSpectating(false);
          return;
        }

        draft.displayRoundIndex = nextRoundIndex;
        publishTournament(draft);
      }

      if (roundIndex === draft.rounds.length - 1) {
        completeTournament(draft);
        return;
      }
    }
  }

  async function advanceAfterPlayerResult(draft, playerStillIn) {
    skipCpuQueueRef.current = false;
    setSpectating(!playerStillIn);

    for (let roundIndex = draft.currentRound; roundIndex < draft.rounds.length; roundIndex += 1) {
      const round = draft.rounds[roundIndex];

      if (roundIndex > 0) {
        const previousWinners = draft.rounds[roundIndex - 1].map((match) => match.winner);
        round.forEach((match, index) => {
          if (!match.fighters[0] || !match.fighters[1]) {
            match.fighters = [
              previousWinners[index * 2] || null,
              previousWinners[index * 2 + 1] || null,
            ];
          }
          match.isPlayerMatch = !draft.playerEliminated && match.fighters.some(
            (fighter) => fighter?.id === draft.player.id,
          );
        });
      }

      draft.currentRound = roundIndex;
      draft.displayRoundIndex = roundIndex;
      publishTournament(draft);

      const completedCpuMatches = await playCpuRound(round, roundIndex, draft.player.id);
      if (!completedCpuMatches || skipCpuQueueRef.current) return;

      publishTournament(draft);

      const nextRoundIndex = roundIndex + 1;
      if (
        nextRoundIndex < draft.rounds.length &&
        round.every((match) => Boolean(match.winner)) &&
        shouldPresentEliminationList(draft.size, roundIndex) &&
        draft.lastTransitionRoundIndex !== roundIndex
      ) {
        const nextRound = draft.rounds[nextRoundIndex];
        const winners = round.map((match) => match.winner);
        nextRound.forEach((match, index) => {
          if (!match.fighters[0] || !match.fighters[1]) {
            match.fighters = [
              winners[index * 2] || null,
              winners[index * 2 + 1] || null,
            ];
          }
          match.isPlayerMatch = !draft.playerEliminated && match.fighters.some(
            (fighter) => fighter?.id === draft.player.id,
          );
        });

        draft.lastTransitionRoundIndex = roundIndex;
        publishTournament(draft);
        await presentRoundTransition(
          round,
          nextRound,
          nextRoundIndex,
          draft.size,
          draft,
          roundIndex,
        );
        if (skipCpuQueueRef.current) return;

        draft.displayRoundIndex = nextRoundIndex;
        publishTournament(draft);
      }

      const nextHumanMatch = round.find((match) =>
        match.isPlayerMatch &&
        !match.winner &&
        match.fighters.some((fighter) => fighter?.id === draft.player.id)
      );

      if (playerStillIn && nextHumanMatch) {
        setSpectating(false);
        setShowEliminationScreen(false);
        navigate("/tournament", {
          replace: true,
          state: { tournament: draft, showResults: false },
        });
        return;
      }

      if (roundIndex === draft.rounds.length - 1) {
        completeTournament(draft);
        return;
      }
    }
  }

  async function processPlayerResult(incomingTournament, result) {
    const updated = {
      ...incomingTournament,
      rounds: copyRounds(incomingTournament.rounds),
    };

    // A bronze-medal battle is a real player match, separate from the main bracket.
    if (result.placementType === "bronze") {
      const bronzeOpponent = updated.placementOpportunity?.opponent;
      if (!bronzeOpponent) return;
      updated.placementResults = {
        ...(updated.placementResults || {}),
        bronzeWinner: result.won ? updated.player : bronzeOpponent,
      };
      updated.placementOpportunity = null;
      playUISound(result.won ? "victory" : "back");
      await finishRemainingCpuRounds(updated, updated.currentRound + 1);
      return;
    }

    const currentRound = updated.rounds[updated.currentRound];
    const match = currentRound?.find((item) => item.id === result.matchId);
    if (!match || match.winner) return;

    const opponent = match.fighters.find((fighter) => fighter.id !== updated.player.id);
    if (!opponent) return;

    match.winner = result.won ? updated.player : opponent;
    updated.playerEliminated = !result.won;
    publishTournament(updated);

    if (!result.won) {
      setShowEliminationScreen(false);
      setSpectating(true);

      // Finish the other matches in the round before offering placement choices.
      const completedRound = await playCpuRound(
        currentRound,
        updated.currentRound,
        updated.player.id,
      );
      if (!completedRound || skipCpuQueueRef.current) return;

      const isSemifinal = updated.currentRound === updated.rounds.length - 2;
      if (isSemifinal) {
        const otherSemifinal = currentRound.find((item) => item.id !== match.id);
        const bronzeOpponent = otherSemifinal?.fighters.find(
          (fighter) => fighter.id !== otherSemifinal.winner?.id,
        );
        updated.placementOpportunity = bronzeOpponent
          ? { type: "bronze", opponent: bronzeOpponent }
          : null;
      } else if (updated.size === 8 && updated.currentRound === 0) {
        updated.placementOpportunity = { type: "consolation" };
      }

      const nextRoundIndex = updated.currentRound + 1;
      if (nextRoundIndex < updated.rounds.length) {
        const nextRound = updated.rounds[nextRoundIndex];
        const previousWinners = currentRound.map((item) => item.winner);
        nextRound.forEach((item, index) => {
          if (!item.fighters[0] || !item.fighters[1]) {
            item.fighters = [
              previousWinners[index * 2] || null,
              previousWinners[index * 2 + 1] || null,
            ];
          }
          item.isPlayerMatch = false;
        });

        updated.displayRoundIndex = nextRoundIndex;
        publishTournament(updated);

        if (
          currentRound.every((item) => Boolean(item.winner)) &&
          shouldPresentEliminationList(updated.size, updated.currentRound) &&
          updated.lastTransitionRoundIndex !== updated.currentRound
        ) {
          updated.lastTransitionRoundIndex = updated.currentRound;
          publishTournament(updated);
          await presentRoundTransition(
            currentRound,
            nextRound,
            nextRoundIndex,
            updated.size,
            updated,
            updated.currentRound,
          );
          if (skipCpuQueueRef.current) return;
          updated.displayRoundIndex = nextRoundIndex;
          publishTournament(updated);
        }
      } else {
        playUISound("back");
        completeTournament(updated);
        return;
      }

      publishTournament(updated);
      setSpectating(false);
      setShowEliminationScreen(true);
      navigate("/tournament", {
        replace: true,
        state: { tournament: updated, showResults: false },
      });
      return;
    }

    playUISound("victory");
    await advanceAfterPlayerResult(updated, true);
  }
  useEffect(() => {
    if (!showEliminationScreen || !tournament?.playerEliminated || tournament?.complete) {
      setShowEliminationPopup(false);
      return undefined;
    }

    setShowEliminationPopup(false);
    const timer = window.setTimeout(() => setShowEliminationPopup(true), 1000);
    return () => window.clearTimeout(timer);
  }, [
    showEliminationScreen,
    tournament?.playerEliminated,
    tournament?.complete,
    tournament?.id,
  ]);

  useEffect(() => {
    const secretResult = location.state?.bracketBakugoResult;
    if (!secretResult) return;
    const updatedTournament = location.state?.bracketBakugoTournament || tournament;
    if (secretResult.won) {
      unlockCharacter("bakugo");
      unlockAchievement("bakugo-secret-conqueror");
      setBakugoChallengeMessage("Bakugo has joined your roster! Secret achievement unlocked.");
    } else {
      setBakugoChallengeMessage("Bakugo defeated you. His secret challenge remains available.");
      setShowBakugoInvite(true);
    }
    setTournament(updatedTournament);
    setShowResults(true);
    navigate("/tournament", { replace: true, state: { tournament: updatedTournament, showResults: true, bakugoChallengeMessage: secretResult.won ? "Bakugo has joined your roster! Secret achievement unlocked." : "Bakugo defeated you. His secret challenge remains available." } });
  }, [location.state?.bracketBakugoResult]);

  useEffect(() => {
    if (location.state?.bakugoChallengeMessage) {
      setBakugoChallengeMessage(location.state.bakugoChallengeMessage);
      navigate(location.pathname, { replace: true, state: { tournament: location.state?.tournament || tournament, showResults: true } });
    }
  }, [location.state?.bakugoChallengeMessage]);

  useEffect(() => {
    if (
      showResults && tournament?.complete && tournament.size === 8 &&
      tournament.humanPlacement === 1 &&
      !getUnlockedCharacters().includes("bakugo") &&
      tournament.bakugoInviteSeen !== true &&
      !showBakugoInvite && !showBakugoDialogue
    ) {
      setTournament((current) => current ? { ...current, bakugoInviteSeen: true } : current);
      setShowBakugoInvite(true);
    }
  }, [showResults, tournament?.complete, tournament?.size, tournament?.humanPlacement, tournament?.bakugoInviteSeen, showBakugoInvite, showBakugoDialogue]);

  useEffect(() => {
    const result = location.state?.tournamentResult;
    const incomingTournament = location.state?.tournament;
    const resultKey = result && incomingTournament
      ? incomingTournament.id + ":" + result.matchId
      : null;

    if (!result || !incomingTournament || processedMatch.current === resultKey) return;
    processedMatch.current = resultKey;
    processPlayerResult(incomingTournament, result).catch((error) => {
      console.error("[Wild Cards Tournament] Could not process match result:", error);
      setShowEliminationScreen(true);
      setSpectating(false);
    });
  }, [location.state]);

  useEffect(() => () => {
    window.clearInterval(revealIntervalRef.current);
    roundTransitionResolveRef.current?.();
    roundTransitionResolveRef.current = null;
  }, []);

  useEffect(() => {
    if (!showResults || !tournament?.complete || celebrationPlayedRef.current === tournament.id) return;
    celebrationPlayedRef.current = tournament.id;
    playUISound("victory");
    const timer = window.setTimeout(() => playUISound("unlock"), 550);
    return () => window.clearTimeout(timer);
  }, [showResults, tournament?.complete, tournament?.id]);

  function openFormatPicker() {
    if (!selectedFighter) return;
    playUISound("click");
    setShowFormatPicker(true);
  }

  function generateBracket() {
    if (!selectedFighter || cpuPool.filter((fighter) => fighter.id !== selectedFighter.id).length < size - 1) return;
    setShowFormatPicker(false);
    skipCpuQueueRef.current = false;
    processedMatch.current = null;
    celebrationPlayedRef.current = "";
    setShowEliminationScreen(false);
    setRoundTransition(null);
    setRevealing(true);
    playUISound("confirm");
    const next = makeTournament(size, selectedFighter);
    window.setTimeout(() => {
      setTournament(next);
      setShowResults(false);
      setRevealPreview(null);
      setRevealing(false);
      playUISound("confirm");
    }, 1000);
  }

  function drawTournament() {
    if (!tournament || revealing || drawComplete) return;

    const selectedCpu = [...cpuPool]
      .filter((fighter) => fighter.id !== tournament.player.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, tournament.size - 1);

    if (selectedCpu.length !== tournament.size - 1) {
      console.error("[Wild Cards Tournament] Not enough unlocked contenders to complete this draw.");
      return;
    }

    const difficulties = ["Easy", "Normal", "Hard"];
    const randomizedCpu = selectedCpu.map((fighter) => ({
      ...fighter,
      tournamentDifficulty: difficulties[Math.floor(Math.random() * difficulties.length)],
    }));
    const finalParticipants = [
      tournament.player,
      randomizedCpu[0],
      ...randomizedCpu.slice(1).sort(() => Math.random() - 0.5),
    ];

    setDrawParticipants(finalParticipants);
    setRevealPreview([...finalParticipants].sort(() => Math.random() - 0.5));
    setRevealing(true);
    playUISound("confirm");
    let step = 0;
    window.clearInterval(revealIntervalRef.current);

    revealIntervalRef.current = window.setInterval(() => {
      playUISound("click");
      step += 1;

      if (step >= 6) {
        setRevealPreview(finalParticipants);
        window.clearInterval(revealIntervalRef.current);
        revealIntervalRef.current = null;
        setDrawComplete(true);
        setRevealing(false);
        playUISound("victory");
      } else {
        setRevealPreview([...finalParticipants].sort(() => Math.random() - 0.5));
      }
    }, 350);
  }

  function startTournament() {
    if (!tournament || revealing || !drawComplete || !drawParticipants) return;

    const finalParticipants = drawParticipants;
    const firstRound = tournament.rounds[0].map((match, index) => ({
      ...match,
      fighters: [finalParticipants[index * 2], finalParticipants[index * 2 + 1]],
      isPlayerMatch: [finalParticipants[index * 2], finalParticipants[index * 2 + 1]]
        .some((fighter) => fighter?.id === tournament.player.id),
    }));

    setTournament((current) => current ? ({
      ...current,
      participants: finalParticipants,
      rounds: [firstRound, ...current.rounds.slice(1)],
      started: true,
    }) : current);
    setDrawComplete(false);
    setRevealPreview(null);
    setRevealing(false);
    playUISound("confirm");
  }

  function exitUnstartedTournament() {
    window.clearInterval(revealIntervalRef.current);
    revealIntervalRef.current = null;
    navigate("/");
  }

  function enterMatch(match) {
    const opponent = match.fighters.find((fighter) => fighter.id !== tournament.player.id);
    if (!opponent) return;

    playUISound("confirm");
    navigate("/battle", {
      state: {
        gameMode: "tournament",
        tournament,
        tournamentMatchId: match.id,
        playerId: tournament.player.id,
        opponentId: opponent.id,
        teamSize: "1v1",
        difficulty: opponent.tournamentDifficulty || "Normal",
        opponentDifficulty: opponent.tournamentDifficulty || "Normal",
        teamControl: "single-player",
        localPvP: false,
        playerCount: 1,
        stageBackground: "arena",
      },
    });
  }


  function enterPlacementMatch() {
    const opponent = tournament?.placementOpportunity?.opponent;
    if (!opponent) return;
    playUISound("confirm");
    navigate("/battle", {
      state: {
        gameMode: "tournament",
        tournament,
        tournamentMatchId: "placement-bronze",
        tournamentPlacement: { type: "bronze" },
        playerId: tournament.player.id,
        opponentId: opponent.id,
        teamSize: "1v1",
        difficulty: opponent.tournamentDifficulty || "Normal",
        opponentDifficulty: opponent.tournamentDifficulty || "Normal",
        teamControl: "single-player",
        localPvP: false,
        playerCount: 1,
        stageBackground: "arena",
      },
    });
  }

  function finishWatchedCpuMatch(winner) {
    const finishMatch = activeCpuResolveRef.current;
    activeCpuResolveRef.current = null;
    setActiveCpuMatch(null);
    finishMatch?.(winner);
  }

  async function watchRemaining() {
    if (!tournament || spectating) return;
    await finishRemainingCpuRounds(
      {
        ...tournament,
        started: true,
        rounds: copyRounds(tournament.rounds),
      },
      tournament.currentRound + 1,
    );
  }

  function forfeitPlacement() {
    if (!tournament || spectating) return;
    const guaranteedPlace =
      tournament.placementOpportunity?.type === "bronze" ? 4 : 8;

    // Forfeit is not Watch Mode: resolve unfinished matches immediately and
    // open the final podium without mounting the CPU battle screen.
    skipCpuQueueRef.current = true;
    roundTransitionResolveRef.current?.();
    roundTransitionResolveRef.current = null;
    setRoundTransition(null);

    const finished = completeRemainingMatches({
      ...tournament,
      started: true,
      playerEliminated: true,
      forcedPlacement: guaranteedPlace,
      rounds: copyRounds(tournament.rounds),
    });

    playUISound("back");
    completeTournament(finished);
  }

  function prepareCpuFinish(source = tournament) {
    if (!source) return null;
    const updated = {
      ...source,
      started: true,
      playerEliminated: true,
      rounds: copyRounds(source.rounds),
    };
    const activeRound = updated.rounds[updated.currentRound];
    const pendingPlayerMatch = activeRound?.find(
      (match) => match.isPlayerMatch && !match.winner,
    );

    if (pendingPlayerMatch) {
      pendingPlayerMatch.winner = pendingPlayerMatch.fighters.find(
        (fighter) => fighter.id !== updated.player.id,
      );
    }
    return completeRemainingMatches(updated);
  }

  function leaveTournament() {
    if (!tournament) return;
    roundTransitionResolveRef.current?.();
    roundTransitionResolveRef.current = null;
    setRoundTransition(null);
    skipCpuQueueRef.current = true;
    window.clearInterval(revealIntervalRef.current);
    revealIntervalRef.current = null;
    setRevealPreview(null);
    setRevealing(false);

    let source = tournament;
    if (activeCpuMatch) {
      const winner = simulateCpuMatch(
        activeCpuMatch.match.fighters[0],
        activeCpuMatch.match.fighters[1],
      );
      const rounds = copyRounds(tournament.rounds);
      const activeMatch = rounds[activeCpuMatch.roundIndex]?.find(
        (match) => match.id === activeCpuMatch.match.id,
      );
      if (activeMatch) activeMatch.winner = winner;
      source = { ...tournament, rounds };
      activeCpuResolveRef.current?.(winner);
      activeCpuResolveRef.current = null;
      setActiveCpuMatch(null);
    }
    const finished = prepareCpuFinish(source);
    if (!finished) return;
    setTournament(finished);
    setShowEliminationScreen(false);
    setShowResults(true);
    setSpectating(false);
    navigate("/tournament", {
      replace: true,
      state: { tournament: finished, showResults: true },
    });
  }

  function restartTournament() {
    roundTransitionResolveRef.current?.();
    roundTransitionResolveRef.current = null;
    setRoundTransition(null);
    skipCpuQueueRef.current = true;
    window.clearInterval(revealIntervalRef.current);
    revealIntervalRef.current = null;
    activeCpuResolveRef.current?.(null);
    activeCpuResolveRef.current = null;
    setActiveCpuMatch(null);
    setRestarting(true);
    setTimeout(() => {
      setTournament(null);
      setShowResults(false);
      setShowEliminationScreen(false);
      setSpectating(false);
      setRevealPreview(null);
      setRevealing(false);
      setRestarting(false);
      setSelectedId("");
      setSize(4);
      processedMatch.current = null;
      navigate("/tournament", { replace: true, state: null });
    }, 480);
  }

  function claimReward() {
    const amount = getRewardAmount(tournament.size, tournament.humanPlacement);
    if (!tournament.rewardClaimed && amount > 0) {
      addCoins(amount);
      playGameSound("purchase");
      const updated = { ...tournament, rewardClaimed: true };
      setTournament(updated);
      navigate("/tournament", { replace: true, state: { tournament: updated, showResults: true } });
    }
  }

  useEffect(() => {
    if (!tournament?.complete || tournament.rewardClaimed) return;
    const amount = getRewardAmount(tournament.size, tournament.humanPlacement);
    const rewardKey = `wildCardsBracketReward_${tournament.id}`;
    let alreadyPaid = false;
    try { alreadyPaid = localStorage.getItem(rewardKey) === "true"; } catch {}
    if (amount > 0 && !alreadyPaid) {
      addCoins(amount);
      try { localStorage.setItem(rewardKey, "true"); } catch {}
    }
    if (tournament.humanPlacement === 1) unlockAchievement("bracket-champion");
    playGameSound("purchase");
    const updated = { ...tournament, rewardClaimed: true, rewardAutoAwarded: true };
    setTournament(updated);
    navigate("/tournament", { replace: true, state: { tournament: updated, showResults: true } });
  }, [tournament?.complete, tournament?.rewardClaimed]);

  if (activeCpuMatch && tournament) {
    const roundLabels = tournament.size === 4
      ? ["SEMIFINALS", "FINAL"]
      : ["QUARTERFINALS", "SEMIFINALS", "FINAL"];
    return (
      <TournamentCpuMatch
        match={activeCpuMatch.match}
        player={tournament.player}
        playerEliminated={tournament.playerEliminated}
        roundLabel={roundLabels[activeCpuMatch.roundIndex] || "CHAMPIONSHIP"}
        matchNumber={activeCpuMatch.matchNumber}
        onComplete={finishWatchedCpuMatch}
        onLeaveTournament={leaveTournament}
        onRestartTournament={restartTournament}
      />
    );
  }

  if (tournament?.complete) {
    const placement = tournament.humanPlacement;
    const suffix = placement === 1 ? "ST" : placement === 2 ? "ND" : placement === 3 ? "RD" : "TH";
    const reward = getRewardAmount(tournament.size, placement);

    return (
      <main className={"wc-tournament wc-tournament-results" + (restarting ? " is-restarting" : "")}>
        {bakugoChallengeMessage && <div className="wc-bakugo-unlock-toast" role="status">{bakugoChallengeMessage}</div>}
        {showBakugoInvite && (
          <div className="wc-bakugo-secret-overlay" role="dialog" aria-modal="true" aria-labelledby="wc-bakugo-invite-title">
            <section className="wc-bakugo-secret-card">
              <span>💥 ✦ 💥</span>
              <p>YOUR BRACKET VICTORY HAS DRAWN A RIVAL</p>
              <img src={fighterImage(roster.find((fighter) => fighter.id === "bakugo"))} alt="Katsuki Bakugo" />
              <h2 id="wc-bakugo-invite-title">A SECRET CHALLENGER APPEARS</h2>
              <strong>Katsuki Bakugo refuses to let you claim the crown unchallenged.</strong>
              <p>Defeat the Explosion Hero to earn him as a permanent fighter.</p>
              <button type="button" onClick={() => setShowBakugoDialogue(true)}>VIEW HIS CHALLENGE ▶</button>
              <button type="button" className="secondary" onClick={() => setShowBakugoInvite(false)}>MAYBE LATER</button>
            </section>
          </div>
        )}
        {showBakugoDialogue && (
          <div className="wc-bakugo-secret-overlay" role="dialog" aria-modal="true" aria-labelledby="wc-bakugo-dialogue-title">
            <section className="wc-bakugo-secret-card wc-bakugo-dialogue-card">
              <div className="wc-bakugo-dialogue-art"><img src={fighterImage(roster.find((fighter) => fighter.id === "bakugo"))} alt="Katsuki Bakugo" /></div>
              <p>KATSUKI BAKUGO · THE EXPLOSION HERO</p>
              <h2 id="wc-bakugo-dialogue-title">"YOU THINK YOU'RE THE BEST? I'LL BLAST THAT TITLE RIGHT OFF YOU!"</h2>
              <blockquote>"Don't get comfortable with that bracket win. Face me at full power and show me what you've got!"</blockquote>
              <span>EXPLOSIVE ADRENALINE · MAXIMUM OUTPUT</span>
              <button type="button" onClick={() => {
                setShowBakugoDialogue(false); setShowBakugoInvite(false);
                navigate("/battle", { state: {
                  gameMode: "quick", playerId: tournament.player.id, opponentId: "bakugo",
                  difficulty: "Hard", opponentDifficulty: "Hard",
                  bracketBakugoChallenge: true, bracketBakugoTournament: tournament,
                }});
              }}>ACCEPT THE CHALLENGE ▶</button>
              <button type="button" className="secondary" onClick={() => setShowBakugoDialogue(false)}>NOT YET</button>
            </section>
          </div>
        )}

        <div className="wc-tourney-confetti" aria-hidden="true">
          {Array.from({ length: 24 }, (_, index) => (
            <i
              key={index}
              style={{
                left: ((index * 37) % 100) + "%",
                animationDelay: ((index % 8) * -0.37) + "s",
                animationDuration: (3.2 + (index % 5) * 0.42) + "s",
              }}
            />
          ))}
        </div>
        <div className="wc-tourney-crown-light" aria-hidden="true" />
        <header className="wc-tourney-header wc-tourney-results-header">
          <span>WILD CARDS</span>
          <span>GRAND CHAMPIONSHIP · FINAL STANDINGS</span>
          <span>TOURNAMENT COMPLETE</span>
        </header>
        <section className="wc-tourney-results-title">
          <p className="wc-tourney-kicker">THE FINAL BELL HAS RUNG</p>
          <h1>THE PODIUM</h1>
          <p>The champion, the podium, and every contender's final position.</p>
        </section>
        <section className="wc-tourney-player-strip wc-tourney-result-player">
          <img src={fighterImage(tournament.player)} alt={fighterName(tournament.player)} />
          <div>
            <small>YOUR TOURNAMENT RESULT</small>
            <strong>{fighterName(tournament.player)}</strong>
          </div>
          <span>{placement}{suffix} PLACE</span>
        </section>
        <section className="wc-tourney-final-standings-layout">
          <Podium placements={tournament.placements} showRewards size={tournament.size} />
          <TournamentPlacementList placements={tournament.placements} />
        </section>
        <section className="wc-tourney-reward-receipt">
          <div>
            <span>YOUR FINISH</span>
            <strong>{placement}{suffix} PLACE</strong>
          </div>
          <div>
            <span>CHAMPIONSHIP PAYOUT</span>
            <strong>{reward.toLocaleString()} <small>COINS</small></strong>
          </div>
          {placement === 1 && (
            <p>Plus a future character unlock, added when the new fighter joins the roster.</p>
          )}
          {placement > 3 && (
            <p>Keep training. Your next run could put you on the podium.</p>
          )}
        </section>
        {reward > 0 && (
          <div className="wc-tourney-reward-auto" role="status">
            <span>✦ COIN REWARD {tournament.rewardClaimed ? "RECEIVED" : "PROCESSING"}</span>
            <strong>+{reward.toLocaleString()} COINS</strong>
            <small>{tournament.rewardClaimed ? "AUTOMATICALLY ADDED TO YOUR WALLET" : "YOUR REWARD IS BEING ADDED"}</small>
          </div>
        )}
        <button className="wc-tourney-new-run" onClick={restartTournament}>
          START A NEW TOURNAMENT <span>↻</span>
        </button>
      </main>
    );
  }

  if (tournament) {
    const roundLabels = tournament.size === 4
      ? ["SEMIFINALS", "FINAL"]
      : ["QUARTERFINALS", "SEMIFINALS", "FINAL"];
    const requestedRoundIndex = Number.isInteger(tournament.displayRoundIndex)
      ? tournament.displayRoundIndex
      : (tournament.currentRound || 0);
    const activeRoundIndex = Math.min(
      Math.max(0, requestedRoundIndex),
      Math.max(0, tournament.rounds.length - 1),
    );
    const activeRound = tournament.rounds[activeRoundIndex] || [];

    return (
      <main className={"wc-tournament wc-tournament-bracket" + (restarting ? " is-restarting" : "")}>
        <header className="wc-tourney-header">
          <button
            className="wc-tourney-exit"
            onClick={tournament.started ? leaveTournament : exitUnstartedTournament}
          >
            {!tournament.started
              ? "← EXIT TO MENU"
              : tournament.playerEliminated
                ? "SKIP TO STANDINGS"
                : "LEAVE & SEE STANDINGS"}
          </button>
          <div className="wc-tourney-header-title">
            <span>WILD CARDS</span>
            <strong>GRAND CHAMPIONSHIP</strong>
          </div>
          <div className="wc-tourney-header-right">
            <span>{tournament.size} CONTENDERS</span>
            {!tournament.started ? (
              <span className="wc-tourney-live-state">{revealing ? "● DRAW IN PROGRESS" : "● BRACKET PREVIEW"}</span>
            ) : (
              <span className="wc-tourney-live-state">● TOURNAMENT LIVE</span>
            )}
          </div>
        </header>

        <div className="wc-tourney-bracket-title">
          <div>
            <p className="wc-tourney-kicker">ONE BRACKET · ONE CHAMPION</p>
            <h1>THE ROAD TO THE CROWN</h1>
          </div>
          <section className="wc-tourney-player-card" aria-label="Your tournament player card">
            <div className="wc-tourney-player-card-art">
              <img src={fighterImage(tournament.player)} alt={fighterName(tournament.player)} />
              <span>WILD CARDS · PLAYER CARD</span>
            </div>
            <div className="wc-tourney-player-card-copy">
              <small>@{getTournamentUsername(tournament)}</small>
              <strong>{fighterName(tournament.player)}</strong>
              <span>{tournament.playerEliminated ? "ELIMINATED" : "IN THE RUNNING"}</span>
            </div>
          </section>
        </div>

        {revealing && (
          <div className="wc-tourney-reveal-status" role="status">
            <span className="wc-tourney-reveal-spinner" />
            <strong>THE CONTENDERS ARE BEING DRAWN</strong>
          </div>
        )}

        <section
          className={
            "wc-tourney-rounds wc-tourney-single-round" +
            (activeRoundIndex === tournament.rounds.length - 1 ? " wc-tourney-finals-layout" : "")
          }
          aria-label={roundLabels[activeRoundIndex] + " matchups"}
        >
          <section
            className={"wc-tourney-round" + (activeRoundIndex === tournament.rounds.length - 1 ? " wc-tourney-finals-round" : "")}
            key={activeRoundIndex}
          >
            {activeRoundIndex === tournament.rounds.length - 1 && (
              <div className="wc-tourney-finals-intro" aria-label="Grand final round">
                <span>THE LAST BATTLE</span>
                <strong>GRAND FINALS</strong>
                <small>ONE MATCH · ONE CHAMPION</small>
              </div>
            )}
            <div className="wc-tourney-round-title">
              <span>ROUND {activeRoundIndex + 1} OF {tournament.rounds.length}</span>
              <h2>{roundLabels[activeRoundIndex] || "CHAMPIONSHIP"}</h2>
              <small>{activeRound.length} MATCH{activeRound.length === 1 ? "" : "ES"}</small>
            </div>
            <div className="wc-tourney-round-matches">
              {activeRound.map((match, matchIndex) => (
                <TournamentMatch
                  key={match.id}
                  match={match}
                  matchIndex={matchIndex}
                  tournament={tournament}
                  revealing={revealing}
                  previewFighters={revealPreview?.[match.id]}
                  onEnterMatch={enterMatch}
                  roundLabel={roundLabels[activeRoundIndex] || "CHAMPIONSHIP"}
                />
              ))}
            </div>
          </section>
          {activeRoundIndex === tournament.rounds.length - 1 && (
            <TournamentFinalStandings tournament={tournament} />
          )}
        </section>

        {tournament.playerEliminated && showEliminationPopup && !tournament.complete && (
          <div className="wc-tourney-ko-popup-backdrop" role="presentation">
            <section
              className="wc-tourney-ko-popup"
              role="dialog"
              aria-modal="true"
              aria-labelledby="wcTourneyKoTitle"
              aria-describedby="wcTourneyKoDescription"
            >
              <div className="wc-tourney-ko-impact" aria-hidden="true">K.O.</div>
              <p className="wc-tourney-ko-kicker">TOURNAMENT ELIMINATION</p>
              <h2 id="wcTourneyKoTitle">
                {tournament.placementOpportunity?.type === "bronze"
                  ? "A SHOT AT THIRD PLACE REMAINS"
                  : "YOUR RUN HAS ENDED"}
              </h2>
              <p id="wcTourneyKoDescription" className="wc-tourney-ko-description">
                {tournament.placementOpportunity?.type === "bronze"
                  ? "Play the bronze-medal match to earn third place, or forfeit and accept fourth."
                  : "Continue to see your final 5th–8th place ranking, or forfeit and accept eighth place."}
              </p>
              <div className="wc-tourney-ko-actions">
                {tournament.placementOpportunity?.type === "bronze" && (
                  <button className="wc-tourney-ko-primary" onClick={enterPlacementMatch}>
                    PLAY FOR 3RD PLACE
                  </button>
                )}
                <button className="wc-tourney-ko-primary" onClick={watchRemaining} disabled={spectating}>
                  {spectating ? "STARTING WATCH MODE..." : "WATCH REMAINING MATCHES"}
                </button>
                <button className="wc-tourney-ko-forfeit" onClick={forfeitPlacement} disabled={spectating}>
                  {tournament.placementOpportunity?.type === "bronze"
                    ? "FORFEIT · ACCEPT 4TH"
                    : "FORFEIT · ACCEPT 8TH"}
                </button>
                <button className="wc-tourney-ko-restart" onClick={restartTournament}>
                  RESTART TOURNAMENT
                </button>
              </div>
            </section>
          </div>
        )}


        {!tournament.started && (
          <TournamentStartPrompt
            tournament={tournament}
            drawParticipants={drawParticipants}
            revealPreview={revealPreview}
            drawComplete={drawComplete}
            revealing={revealing}
            onDraw={drawTournament}
            onStart={startTournament}
            onExit={exitUnstartedTournament}
          />
        )}

        <RoundTransition
          transition={roundTransition}
          onContinue={continueRoundTransition}
        />
      </main>
    );
  }

  return (
    <main className={"wc-tournament wc-tournament-setup" + (restarting ? " is-restarting" : "")}>
      <header className="wc-tourney-header">
        <button className="wc-tourney-exit" onClick={() => navigate("/")}>← MAIN MENU</button>
        <div className="wc-tourney-header-title">
          <span>WILD CARDS</span>
          <strong>GRAND CHAMPIONSHIP</strong>
        </div>
        <span className="wc-tourney-setup-tag">TOURNAMENT MODE</span>
      </header>

      <section className="wc-tourney-setup-title">
        <p className="wc-tourney-kicker">ONE FIGHTER · ONE SHOT AT GLORY</p>
        <h1>ENTER THE TOURNAMENT</h1>
        <p>Choose your bracket size, select your fighter, and fight your way to the crown.</p>
      </section>

      <section className="wc-tourney-character-picker">
        <div className="wc-tourney-section-heading">
          <div>
            <span className="wc-tourney-section-label">CHOOSE YOUR CONTENDER</span>
            <h2>SELECT YOUR FIGHTER</h2>
          </div>
          <span>{available.length} UNLOCKED FIGHTER{available.length === 1 ? "" : "S"}</span>
        </div>
        {available.length > 0 ? (
          <div className="wc-tourney-roster-track">
            {available.map((fighter) => (
              <button
                type="button"
                key={fighter.id}
                className={"wc-tourney-roster-card" + (selectedFighter?.id === fighter.id ? " selected" : "")}
                onClick={() => setSelectedId(fighter.id)}
                aria-pressed={selectedFighter?.id === fighter.id}
              >
                <span className="wc-tourney-roster-image">
                  <img src={fighterImage(fighter)} alt={fighterName(fighter)} />
                  {selectedFighter?.id === fighter.id && <i>✓</i>}
                </span>
                <strong>{fighterName(fighter)}</strong>
                <small>{selectedFighter?.id === fighter.id ? "SELECTED" : "SELECT FIGHTER"}</small>
              </button>
            ))}
          </div>
        ) : (
          <p className="wc-tourney-no-fighters">Unlock a fighter before entering the championship.</p>
        )}
      </section>

      <section className="wc-tourney-prize-section">
        <div className="wc-tourney-section-heading">
          <div>
            <span className="wc-tourney-section-label">THE STAKES</span>
            <h2>CHAMPIONSHIP REWARDS</h2>
          </div>
          <span>CLAIM YOUR PLACE IN HISTORY</span>
        </div>
        <Podium showRewards size={size} />
      </section>

      <footer className="wc-tourney-setup-footer">
        <div>
          <strong>{fighterName(selectedFighter)}</strong>
          <span>YOUR CHAMPIONSHIP PICK</span>
        </div>
        <button className={"wc-tourney-primary-action" + (revealing ? " is-loading" : "")} disabled={!selectedFighter || revealing} onClick={openFormatPicker}>
          GENERATE BRACKET <span>▶</span>
        </button>
      </footer>

      {showFormatPicker && (
        <div className="wc-tourney-format-backdrop">
          <section className="wc-tourney-format-dialog" role="dialog" aria-modal="true" aria-labelledby="wcTourneyFormatTitle">
            <p className="wc-tourney-format-kicker">WILD CARDS · GRAND CHAMPIONSHIP</p>
            <h2 id="wcTourneyFormatTitle">CHOOSE YOUR BRACKET</h2>
            <p className="wc-tourney-format-copy">Select how many fighters will compete before the tournament bracket is generated.</p>

            <div className="wc-tourney-format-options">
              <button
                type="button"
                className={"wc-tourney-format-option" + (size === 4 ? " selected" : "")}
                onClick={() => setSize(4)}
                aria-pressed={size === 4}
                disabled={cpuPool.filter((fighter) => fighter.id !== selectedFighter?.id).length < 3}
              >
                <span className="wc-tourney-format-number">04</span>
                <strong>FIGHTERS</strong>
                <small>2 ROUNDS TO THE CROWN</small>
                <i>SEMIFINALS → GRAND FINAL</i>
                <b>{size === 4 ? "SELECTED FORMAT ✓" : "SELECT 4 FIGHTERS"}</b>
              </button>
              <button
                type="button"
                className={"wc-tourney-format-option" + (size === 8 ? " selected" : "")}
                onClick={() => setSize(8)}
                aria-pressed={size === 8}
                disabled={cpuPool.filter((fighter) => fighter.id !== selectedFighter?.id).length < 7}
              >
                <span className="wc-tourney-format-number">08</span>
                <strong>FIGHTERS</strong>
                <small>3 ROUNDS TO THE CROWN</small>
                <i>QUARTERFINALS → SEMIFINALS → FINAL</i>
                <b>{size === 8 ? "SELECTED FORMAT ✓" : "SELECT 8 FIGHTERS"}</b>
              </button>
            </div>

            <div className="wc-tourney-format-footer">
              <button type="button" className="wc-tourney-format-back" onClick={() => setShowFormatPicker(false)}>
                BACK
              </button>
              <button
                type="button"
                className="wc-tourney-format-confirm"
                onClick={generateBracket}
                disabled={!selectedFighter || cpuPool.filter((fighter) => fighter.id !== selectedFighter.id).length < size - 1}
              >
                GENERATE {String(size).padStart(2, "0")}-FIGHTER BRACKET <span>▶</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
