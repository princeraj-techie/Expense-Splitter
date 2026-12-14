import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid2,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import GroupAddRoundedIcon from '@mui/icons-material/GroupAddRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import { formatCurrency } from '@/lib/format';
import { MemberFormDialog } from '@/features/members';
import { ExpenseFormDialog } from '@/features/expenses';
import { useDashboard } from '../api/dashboardApi';
import { StatCard } from '../components/StatCard';
import { BalancesPanel } from '../components/BalancesPanel';
import { SettlementsPanel } from '../components/SettlementsPanel';
import { CategoryChart } from '../components/CategoryChart';
import { RecentExpensesPanel } from '../components/RecentExpensesPanel';

export const DashboardPage = () => {
  const dashboardQuery = useDashboard();
  const [memberDialogOpen, setMemberDialogOpen] = React.useState(false);
  const [expenseDialogOpen, setExpenseDialogOpen] = React.useState(false);

  const data = dashboardQuery.data;

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h4">Dashboard</Typography>
          <Typography variant="body2" color="text.secondary">
            Real-time balances, dynamic splits, and simplified settlement suggestions.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<GroupAddRoundedIcon />}
            onClick={() => setMemberDialogOpen(true)}
          >
            Add Member
          </Button>
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => setExpenseDialogOpen(true)}
          >
            Add Expense
          </Button>
        </Stack>
      </Stack>

      {dashboardQuery.isError && (
        <Alert severity="error">Unable to load dashboard analytics. Please try refreshing.</Alert>
      )}

      {dashboardQuery.isLoading ? (
        <Grid2 container spacing={2.5}>
          {[1, 2, 3, 4].map((idx) => (
            <Grid2 key={idx} size={{ xs: 12, sm: 6, lg: 3 }}>
              <Card>
                <CardContent>
                  <Skeleton width="50%" />
                  <Skeleton height={44} width="70%" sx={{ mt: 1 }} />
                </CardContent>
              </Card>
            </Grid2>
          ))}
        </Grid2>
      ) : (
        data && (
          <>
            {data.summary.memberCount === 0 && (
              <Alert
                severity="info"
                action={
                  <Button
                    color="inherit"
                    size="small"
                    variant="outlined"
                    onClick={() => setMemberDialogOpen(true)}
                  >
                    Add Member
                  </Button>
                }
              >
                Start by adding at least two friends or roommates to your group, then record shared
                expenses to see instant settlements.
              </Alert>
            )}

            <Grid2 container spacing={2.5}>
              <Grid2 size={{ xs: 12, sm: 6, lg: 3 }}>
                <StatCard
                  title="Total Expenses"
                  value={formatCurrency(data.summary.totalExpenseAmount)}
                  subtitle={`Avg ${formatCurrency(data.summary.averageExpense)} per expense`}
                  icon={<AccountBalanceWalletRoundedIcon />}
                  accentColor="#4F46E5"
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, lg: 3 }}>
                <StatCard
                  title="Transactions"
                  value={data.summary.expenseCount}
                  subtitle="Shared bills recorded"
                  icon={<ReceiptLongRoundedIcon />}
                  accentColor="#0EA5E9"
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, lg: 3 }}>
                <StatCard
                  title="Group Members"
                  value={data.summary.memberCount}
                  subtitle="Active participants"
                  icon={<GroupsRoundedIcon />}
                  accentColor="#10B981"
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, lg: 3 }}>
                <StatCard
                  title="Suggested Transfers"
                  value={data.summary.settlementCount}
                  subtitle="Optimized settlement steps"
                  icon={<SwapHorizRoundedIcon />}
                  accentColor="#F59E0B"
                />
              </Grid2>
            </Grid2>

            <Grid2 container spacing={2.5}>
              <Grid2 size={{ xs: 12, lg: 7 }}>
                <BalancesPanel balances={data.balances} />
              </Grid2>
              <Grid2 size={{ xs: 12, lg: 5 }}>
                <SettlementsPanel settlements={data.settlements} />
              </Grid2>
            </Grid2>

            <Grid2 container spacing={2.5}>
              <Grid2 size={{ xs: 12, lg: 6 }}>
                <CategoryChart categories={data.categoryBreakdown} />
              </Grid2>
              <Grid2 size={{ xs: 12, lg: 6 }}>
                <RecentExpensesPanel expenses={data.recentExpenses} />
              </Grid2>
            </Grid2>
          </>
        )
      )}

      <MemberFormDialog
        open={memberDialogOpen}
        onClose={() => setMemberDialogOpen(false)}
      />
      <ExpenseFormDialog
        open={expenseDialogOpen}
        onClose={() => setExpenseDialogOpen(false)}
      />
    </Stack>
  );
};
