import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import { formatCurrency, getInitials } from '@/lib/format';
import { MemberBalance } from '../types';

interface BalancesPanelProps {
  balances: MemberBalance[];
}

export const BalancesPanel = ({ balances }: BalancesPanelProps) => {
  const maxActivity = Math.max(
    1,
    ...balances.map((b) => Math.max(b.totalPaid, b.totalShare)),
  );

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
          <Box>
            <Typography variant="h6">Member Balances</Typography>
            <Typography variant="caption" color="text.secondary">
              Total paid vs. actual equal share across all expenses
            </Typography>
          </Box>
          <AccountBalanceRoundedIcon color="primary" />
        </Stack>

        {balances.length === 0 ? (
          <Box sx={{ py: 5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Add group members to see individual paid, share, and net balances.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={2}>
            {balances.map((b) => {
              const isOwed = b.status === 'owed';
              const owes = b.status === 'owes';
              const chipColor = isOwed ? 'success' : owes ? 'error' : 'default';
              const chipLabel = isOwed
                ? `Gets back ${formatCurrency(b.netBalance)}`
                : owes
                  ? `Owes ${formatCurrency(Math.abs(b.netBalance))}`
                  : 'Settled';

              return (
                <Box
                  key={b.memberId}
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    spacing={1}
                    sx={{ mb: 1.5 }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Avatar
                        sx={{
                          width: 36,
                          height: 36,
                          bgcolor: b.avatarColor,
                          fontSize: '0.85rem',
                          fontWeight: 700,
                        }}
                      >
                        {getInitials(b.name)}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700}>
                          {b.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" className="tabular-nums">
                          Paid {formatCurrency(b.totalPaid)} · Share {formatCurrency(b.totalShare)}
                        </Typography>
                      </Box>
                    </Stack>

                    <Chip
                      size="small"
                      label={chipLabel}
                      color={chipColor}
                      variant={b.status === 'settled' ? 'outlined' : 'filled'}
                      className="tabular-nums"
                    />
                  </Stack>

                  <Stack spacing={0.75}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography variant="caption" color="text.secondary" sx={{ width: 42 }}>
                        Paid
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={(b.totalPaid / maxActivity) * 100}
                        color="primary"
                        sx={{ flex: 1, height: 6, borderRadius: 4 }}
                      />
                    </Stack>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography variant="caption" color="text.secondary" sx={{ width: 42 }}>
                        Share
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={(b.totalShare / maxActivity) * 100}
                        color="secondary"
                        sx={{ flex: 1, height: 6, borderRadius: 4 }}
                      />
                    </Stack>
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};
