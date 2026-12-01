import { Box, Chip, Paper, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { reportSubject, type Report } from "../../types/report";

interface UnreadReportsPanelProps {
    unreadCount: number;
    reports: Report[];
}

export function UnreadReportsPanel({ unreadCount, reports }: UnreadReportsPanelProps) {
    if (unreadCount === 0) return null;

    return (
        <Paper sx={{ p: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                <Typography variant="subtitle1">Raporty do przeczytania</Typography>
                <Chip size="small" color="primary" label={unreadCount} />
            </Box>
            {reports.map((report) => (
                <Box
                    key={report.id}
                    component={RouterLink}
                    to={`/reports/${report.id}`}
                    sx={{
                        display: "block",
                        px: 0.5,
                        py: 0.75,
                        borderRadius: 1,
                        textDecoration: "none",
                        color: "inherit",
                        "&:hover": { bgcolor: "action.hover" },
                    }}
                >
                    <Typography variant="body2" noWrap>{report.title}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
                        {reportSubject(report)} · {report.authorName}
                    </Typography>
                </Box>
            ))}
            <Typography
                component={RouterLink}
                to="/reports"
                variant="body2"
                color="primary"
                sx={{ display: "inline-block", mt: 1, textDecoration: "none" }}
            >
                Wszystkie raporty
            </Typography>
        </Paper>
    );
}