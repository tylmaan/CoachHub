import { Box, Chip, Divider } from "@mui/material";

interface EventSeparatorProps {
    label: string;
    strong?: boolean;
}

export function EventSeparator({ 
    label, 
    strong = false
}: EventSeparatorProps) {
    return (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, my: strong ? 1.5 : 1 }}>
            <Divider sx={{ flex: 1 }} />
            <Chip
                size="small"
                label={label}
                color={strong ? "primary" : "default"}
                variant={strong ? "filled" : "outlined"}
            />
            <Divider sx={{ flex: 1 }} />
        </Box>
    );
}