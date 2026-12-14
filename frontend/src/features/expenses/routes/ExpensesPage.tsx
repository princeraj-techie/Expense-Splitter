import * as React from 'react';
import {
  Alert,
  Avatar,
  AvatarGroup,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { formatCurrency, formatDate, getInitials } from '@/lib/format';
import { useMembers } from '@/features/members';
import { useDeleteExpense, useExpenses } from '../api/expensesApi';
import { ExpenseFormDialog } from '../components/ExpenseFormDialog';
import { EXPENSE_CATEGORIES, Expense } from '../types';

export const ExpensesPage = () => {
  const membersQuery = useMembers();
  const members = membersQuery.data?.members ?? [];

  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [paidById, setPaidById] = React.useState('');
  const [sortBy, setSortBy] = React.useState<'expenseDate' | 'amount'>('expenseDate');
  const [sortOrder, setSortOrder] = React.useState<'desc' | 'asc'>('desc');

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Expense | null>(null);

  const expensesQuery = useExpenses({
    page: page + 1,
    limit: rowsPerPage,
    search: search.trim() || undefined,
    category: category || undefined,
    paidById: paidById || undefined,
    sortBy,
    sortOrder,
  });

  const deleteExpense = useDeleteExpense();

  const items = expensesQuery.data?.items ?? [];
  const total = expensesQuery.data?.pagination.total ?? 0;

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteExpense.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h4">Expenses</Typography>
          <Typography variant="body2" color="text.secondary">
            Track shared spending, inspect per-person shares, and recalculate balances automatically.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={handleOpenAdd}
        >
          Add Expense
        </Button>
      </Stack>

      <Card>
        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', md: 'center' }}
          >
            <TextField
              size="small"
              placeholder="Search title or notes..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              sx={{ flex: 1, minWidth: 200 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <FormControl size="small" sx={{ minWidth: 170 }}>
              <InputLabel>Category</InputLabel>
              <Select
                label="Category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All Categories</MenuItem>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Paid By</InputLabel>
              <Select
                label="Paid By"
                value={paidById}
                onChange={(e) => {
                  setPaidById(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All Members</MenuItem>
                {members.map((m) => (
                  <MenuItem key={m.id} value={m.id}>
                    {m.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Sort By</InputLabel>
              <Select
                label="Sort By"
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [by, ord] = e.target.value.split(':') as [
                    'expenseDate' | 'amount',
                    'desc' | 'asc',
                  ];
                  setSortBy(by);
                  setSortOrder(ord);
                  setPage(0);
                }}
              >
                <MenuItem value="expenseDate:desc">Newest First</MenuItem>
                <MenuItem value="expenseDate:asc">Oldest First</MenuItem>
                <MenuItem value="amount:desc">Highest Amount</MenuItem>
                <MenuItem value="amount:asc">Lowest Amount</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </CardContent>
      </Card>

      {expensesQuery.isError && (
        <Alert severity="error">Failed to load expenses. Please try again.</Alert>
      )}

      <Card>
        {expensesQuery.isLoading ? (
          <CardContent>
            {[1, 2, 3, 4].map((row) => (
              <Skeleton key={row} height={52} sx={{ my: 0.75 }} />
            ))}
          </CardContent>
        ) : items.length === 0 ? (
          <CardContent sx={{ py: 7, textAlign: 'center' }}>
            <ReceiptLongRoundedIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
            <Typography variant="h6">No expenses found</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              {members.length === 0
                ? 'Start by adding members to your group, then record your first shared expense.'
                : 'Record an expense or adjust your active filters.'}
            </Typography>
            {members.length > 0 && (
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={handleOpenAdd}>
                Add Expense
              </Button>
            )}
          </CardContent>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Title & Category</TableCell>
                    <TableCell>Paid By</TableCell>
                    <TableCell>Split Between</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((expense) => (
                    <TableRow key={expense.id} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Typography variant="body2" color="text.secondary">
                          {formatDate(expense.expenseDate)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight={700}>
                          {expense.title}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                          <Chip label={expense.category} size="small" variant="outlined" />
                          {expense.notes && (
                            <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 200 }}>
                              {expense.notes}
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Avatar
                            sx={{
                              width: 28,
                              height: 28,
                              bgcolor: expense.paidBy.avatarColor,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            {getInitials(expense.paidBy.name)}
                          </Avatar>
                          <Typography variant="body2" fontWeight={600}>
                            {expense.paidBy.name}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Tooltip
                          title={
                            <Stack spacing={0.25} sx={{ p: 0.5 }}>
                              {expense.participants.map((p) => (
                                <Typography key={p.memberId} variant="caption">
                                  {p.name}: {formatCurrency(p.shareAmount)}
                                </Typography>
                              ))}
                            </Stack>
                          }
                        >
                          <Stack direction="row" spacing={1} alignItems="center">
                            <AvatarGroup max={4} sx={{ '& .MuiAvatar-root': { width: 26, height: 26, fontSize: '0.7rem' } }}>
                              {expense.participants.map((p) => (
                                <Avatar key={p.memberId} sx={{ bgcolor: p.avatarColor }}>
                                  {getInitials(p.name)}
                                </Avatar>
                              ))}
                            </AvatarGroup>
                            <Typography variant="caption" color="text.secondary">
                              {expense.participantCount}{' '}
                              {expense.participantCount === 1 ? 'person' : 'people'}
                            </Typography>
                          </Stack>
                        </Tooltip>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle2" fontWeight={800} className="tabular-nums">
                          {formatCurrency(expense.amount)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" className="tabular-nums">
                          {expense.participants.length > 1 &&
                          Math.max(...expense.participants.map((p) => p.shareAmount)) -
                            Math.min(...expense.participants.map((p) => p.shareAmount)) >
                            0.02
                            ? 'Custom split'
                            : `~${formatCurrency(expense.amount / Math.max(1, expense.participantCount))}/ea`}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" justifyContent="flex-end" spacing={0.5}>
                          <Tooltip title="Edit expense">
                            <IconButton size="small" onClick={() => handleOpenEdit(expense)}>
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete expense">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => setDeleteTarget(expense)}
                            >
                              <DeleteOutlineRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={total}
              page={page}
              onPageChange={(_e, nextPage) => setPage(nextPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </>
        )}
      </Card>

      <ExpenseFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        expense={editingExpense}
      />

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Expense</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Delete <strong>{deleteTarget?.title}</strong> ({formatCurrency(deleteTarget?.amount ?? 0)})?
            All member balances and settlement suggestions will be recalculated immediately.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleteTarget(null)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmDelete}
            disabled={deleteExpense.isPending}
          >
            {deleteExpense.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};
