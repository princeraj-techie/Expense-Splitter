import { Link as RouterLink } from 'react-router-dom';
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
import { formatCurrency, formatDate, getInitials } from '@/lib/format';
import { DashboardSummaryResponse } from '../types';

interface RecentExpensesPanelProps {
  expenses: DashboardSummaryResponse['recentExpenses'];
}

export const RecentExpensesPanel = ({ expenses }: RecentExpensesPanelProps) => {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6">Recent Expenses</Typography>
            <Typography variant="caption" color="text.secondary">
              Latest shared transactions
            </Typography>
          </Box>
          <Button
            component={RouterLink}
            to="/app/expenses"
            size="small"
            endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
          >
            View All
          </Button>
        </Stack>

        {expenses.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No expenses recorded yet.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1.5}>
            {expenses.map((exp) => (
              <Stack
                key={exp.id}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{
                  p: 1.5,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                  <Avatar
                    sx={{
                      width: 34,
                      height: 34,
                      bgcolor: exp.paidBy.avatarColor,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {getInitials(exp.paidBy.name)}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={700} noWrap>
                      {exp.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {exp.paidBy.name} paid · {exp.participantCount} split · {formatDate(exp.expenseDate)}
                    </Typography>
                  </Box>
                </Stack>

                <Stack alignItems="flex-end" spacing={0.25} sx={{ flexShrink: 0, ml: 1 }}>
                  <Typography variant="subtitle2" fontWeight={800} className="tabular-nums">
                    {formatCurrency(exp.amount)}
                  </Typography>
                  <Chip label={exp.category} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.68rem' }} />
                </Stack>
              </Stack>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};
