import type { Match } from "./match";

export type Outcome = "W" | "R" | "P";

export type PlayedMatch = Match & { scoreFor: number; scoreAgainst: number };

export function outcomeOf(scoreFor: number, scoreAgainst: number): Outcome {
    if (scoreFor > scoreAgainst) return "W";
    if (scoreFor < scoreAgainst) return "P";
    return "R";
}

function isPlayed(match: Match): match is PlayedMatch {
    return match.status === "Played" && match.scoreFor !== null && match.scoreAgainst !== null;
}

export function lastResults(matches: Match[], count: number): PlayedMatch[] {
    return matches
        .filter(isPlayed)
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
        .slice(0, count);
}