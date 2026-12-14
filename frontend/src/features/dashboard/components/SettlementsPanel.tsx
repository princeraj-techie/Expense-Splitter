import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import { formatCurrency, getInitials } from '@/lib/format';
import { toaster } from '@/lib/toaster';
import { SimplifiedSettlement } from '../types';

interface SettlementsPanelProps {
  settlements: SimplifiedSettlement[];
}

export const SettlementsPanel = ({ settlements }: SettlementsPanelProps) => {
  const handleCopy = async () => {
    const lines = settlements.map(
      (s) => `${s.fromMemberName} pays ${s.toMemberName}: ${formatCurrency(s.amount)}`,
    );
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toaster.success('Copied', 'Simplified settlement plan copied to clipboard');
    } catch {
      toaster.error('Copy failed', 'Unable to access clipboard in this browser context');
    }
  };

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="h6">Suggested Settlements</Typography>
              {settlements.length > 0 && (
                <Chip
                  size="small"
                  label={`${settlements.length} ${settlements.length === 1 ? 'transfer' : 'transfers'}`}
                  color="primary"
                  variant="outlined"
                />
              )}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Simplified direct payments eliminating intermediate transfers
            </Typography>
          </Box>

          {settlements.length > 0 ? (
            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyRoundedIcon fontSize="small" />}
              onClick={handleCopy}
            >
              Copy
            </Button>
          ) : (
            <SwapHorizRoundedIcon color="success" />
          )}
        </Stack>

        {settlements.length === 0 ? (
          <Box
            sx={{
              py: 5,
              px: 2,
              textAlign: 'center',
              borderRadius: 3,
              bgcolor: 'action.hover',
            }}
          >
            <CheckCircleOutlineRoundedIcon sx={{ fontSize: 42, color: 'success.main', mb: 1 }} />
            <Typography variant="subtitle1" fontWeight={700}>
              All Balances Settled!
            </Typography>
            <Typography variant="body2" color="text.secondary">
              No pending transfers are needed right now.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1.5}>
            {settlements.map((s) => (
              <Box
                key={`${s.fromMemberId}-${s.toMemberId}`}
                sx={{
                  p: 2,
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                  flexWrap: 'wrap',
                  transition: 'border-color 0.15s ease',
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flex: 1, minWidth: 200 }}>
                  <Avatar
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: s.fromAvatarColor,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {getInitials(s.fromMemberName)}
                  </Avatar>
                  <Typography variant="body2" fontWeight={700}>
                    {s.fromMemberName}
                  </Typography>

                  <Chip
                    size="small"
                    icon={<ArrowForwardRoundedIcon fontSize="small" />}
                    label="pays"
                    variant="outlined"
                    sx={{ height: 24 }}
                  />

                  <Avatar
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: s.toAvatarColor,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {getInitials(s.toMemberName)}
                  </Avatar>
                  <Typography variant="body2" fontWeight={700}>
                    {s.toMemberName}
                  </Typography>
                </Stack>

                <Chip
                  label={formatCurrency(s.amount)}
                  color="success"
                  sx={{ fontWeight: 800, fontSize: '0.875rem' }}
                  className="tabular-nums"
                />
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};
