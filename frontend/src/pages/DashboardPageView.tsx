import { Box, Typography, Paper, Avatar } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Jersey } from "../components/Jersey";
import type { TeamSummary } from '../types/team';
import type { Match } from '../types/match';
import type { Report } from '../types/report';
import type { PlayedMatch } from '../types/matchResult';
import { BACKEND_ORIGIN } from '../api/axiosInstance';
import { NextMatchesStrip } from '../components/dashboard/NextMatchesStrip';
import { RecentResultsPanel } from '../components/dashboard/RecentResultsPanel';
import { UnreadReportsPanel } from '../components/dashboard/UnreadReportsPanel';

export interface Tile {
    label: string;
    path: string;
    icon: React.ReactNode;
}

interface DashboardPageViewProps {
    tiles: Tile[];
    team: TeamSummary | null;
    upcoming: Match[];
    recent: PlayedMatch[];
    unreadCount: number;
    unreadReports: Report[];
}

export function DashboardPageView({ 
    tiles, 
    team, 
    upcoming, 
    recent, 
    unreadCount, 
    unreadReports 
}: DashboardPageViewProps) {
    const hasPanels = team !== null && (recent.length > 0 || unreadCount > 0);

    return (
        <Box>
            {team && (
                <Paper sx={{ p: 2, mb: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
                    {team.logoUrl ? (
                        <Avatar src={`${BACKEND_ORIGIN}${team.logoUrl}`} variant="rounded" sx={{ width: 52, height: 52 }} />
                    ) : (
                        <Avatar variant="rounded" sx={{ width: 52, height: 52 }}>{team.name[0]}</Avatar>
                    )}
                    <Typography variant="h6" sx={{ flex: 1 }}>{team.name}</Typography>
                    <Box sx={{ display: 'flex', gap: 2, width: { xs: '100%', sm: 'auto' }, justifyContent: { xs: 'space-around', sm: 'flex-start' } }}>
                        {[
                            { label: 'Domowa', kit: team.homeKit },
                            { label: 'Wyjazdowa', kit: team.awayKit },
                            { label: 'Bramkarz', kit: team.goalkeeperKit },
                        ].map((item) => (
                            <Box key={item.label} sx={{ textAlign: 'center' }}>
                                <Jersey kit={item.kit} number={null} size={48} />
                                <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                                    {item.label}
                                </Typography>
                            </Box>
                        ))}
                    </Box>
                </Paper>
            )}

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ flex: { xs: '1 1 100%', lg: '1 1 0' }, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    {team && <NextMatchesStrip matches={upcoming} teamLeague={team.league} />}
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: 'repeat(auto-fit, minmax(160px, 1fr))',
                                lg: hasPanels ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(160px, 1fr))',
                            },
                            flex: 1,
                            gap: 2,
                        }}
                    >
                        {tiles.map((tile) => (
                            <Paper
                                key={tile.path}
                                component={RouterLink}
                                to={tile.path}
                                sx={{
                                    p: 3,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    gap: 1,
                                    textDecoration: 'none',
                                    color: 'inherit',
                                    "&:hover": { backgroundColor: 'action.hover' },
                                }}
                            >
                                {tile.icon}
                                <Typography variant="subtitle1">{tile.label}</Typography>
                            </Paper>
                        ))}
                    </Box>
                </Box>
                {hasPanels && (
                    <Box
                        sx={{
                            flex: { xs: '1 1 100%', lg: '0 0 340px' },
                            minWidth: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                            '& > :last-child': { flex: 1 },
                        }}
                    >
                        <RecentResultsPanel matches={recent} />
                        <UnreadReportsPanel unreadCount={unreadCount} reports={unreadReports} />
                    </Box>
                )}
            </Box>
        </Box>
    );
}