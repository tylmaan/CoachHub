import { Box, Paper, Typography, useTheme } from "@mui/material";
import { Link as RouterLink} from "react-router-dom";
import { outcomeOf, type PlayedMatch } from "../../types/matchResult";
import { parseMatchDate} from "../../types/matchSchedule";

interface RecentResultsPanelProps {
    matches: PlayedMatch[];
}

export function RecentResultsPanel({ matches }: RecentResultsPanelProps) {
    const theme = useTheme();

    if (matches.length === 0) return null;

    const colors = {
        W: theme.palette.success.main,
        R: theme.palette.grey[600],
        P: theme.palette.error.main,
    };

    return (
        <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>
                Ostatnie wyniki
            </Typography>
            {matches.map((match) => {
                const outcome = outcomeOf(match.scoreFor, match.scoreAgainst);
                const date = parseMatchDate(match.date).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
                const venue = match.isHome === null ? "" : match.isHome ? " · Dom" : " · Wyjazd";
                
                return (
                    <Box
                        key={match.id}
                        component={RouterLink}
                        to={`/matches/${match.id}`}
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.5,
                            px: 0.5,
                            py: 0.75,
                            borderRadius: 1,
                            textDecoration: "none",
                            color: "inherit",
                            "&:hover": { bgcolor: "action.hover" },
                        }}
                    >
                        <Box
                            sx={{
                                width: 28,
                                height: 28,
                                flexShrink: 0,
                                borderRadius: 1,
                                bgcolor: colors[outcome],
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 13,
                                fontWeight: 500,
                            }}
                        >
                            {outcome}
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Typography variant="body2" noWrap>{match.opponent}</Typography>
                            <Typography variant="caption" color="text.secondary">{date}{venue}</Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0 }}>
                            {match.scoreFor}:{match.scoreAgainst}
                        </Typography>
                    </Box>
                );
            })}
        </Paper>
    );
}