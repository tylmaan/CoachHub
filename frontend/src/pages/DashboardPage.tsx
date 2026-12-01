import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getTeams } from '../api/teamsApi';
import { getMatches } from '../api/matchesApi';
import { getReports } from '../api/reportsApi';
import type { TeamSummary } from '../types/team';
import type { Match } from '../types/match';
import type { ReportPage } from '../types/report';
import { nextMatches } from "../types/matchSchedule";
import { lastResults } from "../types/matchResult";
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SportsSoccerOutlinedIcon from '@mui/icons-material/SportsSoccerOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import { DashboardPageView } from './DashboardPageView';
import type { Tile } from './DashboardPageView';

export function DashboardPage() {
    const { roles } = useAuth();
    const isAdmin = roles?.includes('Admin');
    const [team, setTeam] = useState<TeamSummary | null>(null);
    const [matches, setMatches] = useState<Match[]>([]);
    const [unread, setUnread] = useState<ReportPage | null>(null);

    useEffect(() => {
        if (isAdmin) return;
        getTeams()
            .then((teams) => setTeam(teams[0] ?? null))
            .catch(() => {});
        getMatches()
            .then(setMatches)
            .catch(() => {});
        getReports({ days: 30, kinds: [], authors: [], unreadOnly: true, highPriorityOnly: false, search: '' })
            .then(setUnread)
            .catch(() => {});
    }, [isAdmin]);

    const upcoming = nextMatches(matches, 3);
    const recent = lastResults(matches, 5);

    const tiles: Tile[] = isAdmin 
        ?[
            { label: 'Drużyny', path: '/teams', icon: <ShieldOutlinedIcon sx={{ fontSize: 32 }} /> },
            { label: 'Użytkownicy', path: '/users', icon: <ManageAccountsOutlinedIcon sx={{ fontSize: 32 }} /> }
        ]
        : [
            { label: 'Zawodnicy', path: '/players', icon: <GroupsOutlinedIcon sx={{ fontSize: 32 }} /> },
            { label: 'Mecze', path: '/matches', icon: <SportsSoccerOutlinedIcon sx={{ fontSize: 32 }} /> },
            { label: 'Statystyki', path: '/stats', icon: <BarChartOutlinedIcon sx={{ fontSize: 32 }} /> },
            { label: 'Raporty', path: '/reports', icon: <AssignmentOutlinedIcon sx={{ fontSize: 32 }} /> }
        ];

    return <DashboardPageView 
        tiles={tiles} 
        team={team} 
        upcoming={upcoming} 
        recent={recent} 
        unreadCount={unread?.unreadCount ?? 0}
        unreadReports={unread?.items.slice(0, 3) ?? []}
    />;
} 