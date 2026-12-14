import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormHelperText,
  Grid2,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import {
  distributeCentsEqually,
  formatCurrency,
  fromCents,
  getInitials,
  rebalanceSplitsAfterEdit,
  syncSplitsWithAmountAndParticipants,
  toCents,
} from '@/lib/format';
import { useMembers } from '@/features/members';
import { EXPENSE_CATEGORIES, Expense } from '../types';
import { useCreateExpense, useUpdateExpense } from '../api/expensesApi';

const expenseSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .positive('Amount must be greater than zero')
    .max(999999999.99, 'Amount is too large'),
  category: z.string().min(1, 'Category is required'),
  expenseDate: z.string().min(1, 'Date is required'),
  paidById: z.string().uuid('Please select who paid'),
  participantIds: z.array(z.string().uuid()).min(1, 'Select at least one participant'),
  notes: z.string().max(500).optional(),
});

type ExpenseFormValues = z.infer<typeof expenseSchema>;

interface ExpenseFormDialogProps {
  open: boolean;
  onClose: () => void;
  expense?: Expense | null;
}

export const ExpenseFormDialog = ({ open, onClose, expense }: ExpenseFormDialogProps) => {
  const isEditing = !!expense;
  const membersQuery = useMembers();
  const members = React.useMemo(
    () => membersQuery.data?.members ?? [],
    [membersQuery.data?.members],
  );

  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();

  const todayIso = React.useMemo(() => new Date().toISOString().split('T')[0], []);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      title: '',
      amount: undefined as unknown as number,
      category: EXPENSE_CATEGORIES[0],
      expenseDate: todayIso,
      paidById: '',
      participantIds: [],
      notes: '',
    },
  });

  const [sharesCents, setSharesCents] = React.useState<Record<string, number>>({});
  const [shareInputs, setShareInputs] = React.useState<Record<string, string>>({});
  const [pinnedOrder, setPinnedOrder] = React.useState<string[]>([]);
  const [splitError, setSplitError] = React.useState<string | null>(null);

  const wasOpenRef = React.useRef(false);
  const lastSyncKeyRef = React.useRef<string>('');

  const formatShareMapToInputs = React.useCallback((map: Record<string, number>) => {
    const inputs: Record<string, string> = {};
    for (const [id, cents] of Object.entries(map)) {
      inputs[id] = fromCents(cents).toFixed(2);
    }
    return inputs;
  }, []);

  React.useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;

    if (!open || !justOpened) return;

    setSplitError(null);

    if (expense) {
      const pIds = expense.participants.map((p) => p.memberId);
      const totalCents = toCents(expense.amount);
      const loadedShares: Record<string, number> = {};
      for (const p of expense.participants) {
        loadedShares[p.memberId] = toCents(p.shareAmount);
      }

      const equalMap = distributeCentsEqually(totalCents, pIds);
      const isEqual = pIds.every((id) => equalMap.get(id) === loadedShares[id]);

      lastSyncKeyRef.current = `${totalCents}|${pIds.join(',')}`;
      setSharesCents(loadedShares);
      setShareInputs(formatShareMapToInputs(loadedShares));
      setPinnedOrder(isEqual ? [] : pIds);

      reset({
        title: expense.title,
        amount: expense.amount,
        category: expense.category,
        expenseDate: expense.expenseDate,
        paidById: expense.paidById,
        participantIds: pIds,
        notes: expense.notes ?? '',
      });
    } else {
      const defaultPIds = members.map((m) => m.id);
      lastSyncKeyRef.current = `0|${defaultPIds.join(',')}`;
      setSharesCents({});
      setShareInputs({});
      setPinnedOrder([]);

      reset({
        title: '',
        amount: undefined as unknown as number,
        category: EXPENSE_CATEGORIES[0],
        expenseDate: todayIso,
        paidById: members[0]?.id ?? '',
        participantIds: defaultPIds,
        notes: '',
      });
    }
  }, [open, expense, members, reset, todayIso, formatShareMapToInputs]);

  const watchedAmount = Number(watch('amount') || 0);
  const totalCents = toCents(watchedAmount);
  const rawParticipantIds = watch('participantIds');
  const watchedParticipantIds = React.useMemo(
    () => rawParticipantIds ?? [],
    [rawParticipantIds],
  );

  React.useEffect(() => {
    if (!open) return;
    const syncKey = `${totalCents}|${watchedParticipantIds.join(',')}`;
    if (syncKey === lastSyncKeyRef.current) return;
    lastSyncKeyRef.current = syncKey;

    if (totalCents <= 0 || watchedParticipantIds.length === 0) {
      setSharesCents({});
      setShareInputs({});
      setPinnedOrder([]);
      setSplitError(null);
      return;
    }

    const synced = syncSplitsWithAmountAndParticipants({
      totalCents,
      participantIds: watchedParticipantIds,
      currentSharesCents: sharesCents,
      pinnedOrder,
    });
    setSharesCents(synced.sharesCents);
    setShareInputs(formatShareMapToInputs(synced.sharesCents));
    setPinnedOrder(synced.pinnedOrder);
    setSplitError(null);
  }, [open, totalCents, watchedParticipantIds, sharesCents, pinnedOrder, formatShareMapToInputs]);

  const allocatedCents = React.useMemo(
    () => watchedParticipantIds.reduce((sum, id) => sum + (sharesCents[id] ?? 0), 0),
    [watchedParticipantIds, sharesCents],
  );
  const remainingCents = totalCents - allocatedCents;

  const handleShareChange = (memberId: string, rawValue: string) => {
    setShareInputs((prev) => ({ ...prev, [memberId]: rawValue }));

    if (totalCents <= 0) return;

    if (rawValue.trim() === '') {
      const result = rebalanceSplitsAfterEdit({
        totalCents,
        participantIds: watchedParticipantIds,
        currentSharesCents: sharesCents,
        pinnedOrder,
        editedMemberId: memberId,
        editedCents: 0,
      });
      setSharesCents(result.sharesCents);
      setPinnedOrder(result.pinnedOrder);
      setSplitError(null);
      setShareInputs((prev) => {
        const next: Record<string, string> = { ...prev, [memberId]: rawValue };
        for (const id of watchedParticipantIds) {
          if (id !== memberId) {
            next[id] = fromCents(result.sharesCents[id] ?? 0).toFixed(2);
          }
        }
        return next;
      });
      return;
    }

    const numeric = Number(rawValue);
    if (!Number.isFinite(numeric) || numeric < 0) {
      setSplitError('Split amount must be zero or positive');
      return;
    }

    const editedCents = toCents(numeric);
    if (editedCents > totalCents) {
      setSharesCents((prev) => ({ ...prev, [memberId]: editedCents }));
      setSplitError(
        `Individual split cannot exceed total amount (${formatCurrency(fromCents(totalCents))})`,
      );
      return;
    }

    const result = rebalanceSplitsAfterEdit({
      totalCents,
      participantIds: watchedParticipantIds,
      currentSharesCents: sharesCents,
      pinnedOrder,
      editedMemberId: memberId,
      editedCents,
    });

    setSplitError(null);
    setSharesCents(result.sharesCents);
    setPinnedOrder(result.pinnedOrder);
    setShareInputs((prev) => {
      const next: Record<string, string> = { ...prev, [memberId]: rawValue };
      for (const id of watchedParticipantIds) {
        if (id !== memberId) {
          next[id] = fromCents(result.sharesCents[id] ?? 0).toFixed(2);
        }
      }
      return next;
    });
  };

  const handleShareBlur = (memberId: string) => {
    const raw = shareInputs[memberId];
    if (raw === undefined || raw.trim() === '') {
      setShareInputs((prev) => ({
        ...prev,
        [memberId]: fromCents(sharesCents[memberId] ?? 0).toFixed(2),
      }));
      return;
    }
    const numeric = Number(raw);
    if (Number.isFinite(numeric) && numeric >= 0 && toCents(numeric) <= totalCents) {
      setShareInputs((prev) => ({
        ...prev,
        [memberId]: fromCents(sharesCents[memberId] ?? 0).toFixed(2),
      }));
    }
  };

  const handleResetEqualSplit = () => {
    if (totalCents <= 0 || watchedParticipantIds.length === 0) return;
    const equalMap = distributeCentsEqually(totalCents, watchedParticipantIds);
    const nextShares: Record<string, number> = {};
    equalMap.forEach((cents, id) => {
      nextShares[id] = cents;
    });
    setSharesCents(nextShares);
    setShareInputs(formatShareMapToInputs(nextShares));
    setPinnedOrder([]);
    setSplitError(null);
  };

  const toggleParticipant = (memberId: string) => {
    const exists = watchedParticipantIds.includes(memberId);
    const next = exists
      ? watchedParticipantIds.filter((id) => id !== memberId)
      : [...watchedParticipantIds, memberId];
    setValue('participantIds', next, { shouldValidate: true });
  };

  const selectAllParticipants = () => {
    setValue(
      'participantIds',
      members.map((m) => m.id),
      { shouldValidate: true },
    );
  };

  const clearParticipants = () => {
    setValue('participantIds', [], { shouldValidate: true });
  };

  const isPending = createExpense.isPending || updateExpense.isPending;

  const onSubmit = (values: ExpenseFormValues) => {
    const submitTotalCents = toCents(values.amount);
    const submitAllocatedCents = values.participantIds.reduce(
      (sum, id) => sum + (sharesCents[id] ?? 0),
      0,
    );

    if (splitError || submitAllocatedCents !== submitTotalCents) {
      setSplitError('Individual splits must sum to the total expense amount');
      return;
    }

    const payload = {
      title: values.title.trim(),
      amount: Number(values.amount.toFixed(2)),
      category: values.category,
      expenseDate: values.expenseDate,
      paidById: values.paidById,
      participantIds: values.participantIds,
      splits: values.participantIds.map((memberId) => ({
        memberId,
        shareAmount: fromCents(sharesCents[memberId] ?? 0),
      })),
      notes: values.notes?.trim() ? values.notes.trim() : null,
    };

    if (isEditing && expense) {
      updateExpense.mutate(
        { expenseId: expense.id, data: payload },
        { onSuccess: () => onClose() },
      );
    } else {
      createExpense.mutate(payload, { onSuccess: () => onClose() });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle sx={{ pb: 1 }}>
          {isEditing ? 'Edit Expense' : 'Record New Expense'}
        </DialogTitle>
        <DialogContent>
          {members.length === 0 ? (
            <Alert severity="warning" sx={{ mt: 1 }}>
              Please add at least one member before recording an expense.
            </Alert>
          ) : (
            <Stack spacing={2.25} sx={{ mt: 1 }}>
              <TextField
                label="Expense Title"
                fullWidth
                autoFocus
                placeholder="e.g. Goa Trip Dinner"
                error={!!errors.title}
                helperText={errors.title?.message}
                {...register('title')}
              />

              <Grid2 container spacing={2}>
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Amount"
                    type="number"
                    fullWidth
                    placeholder="0.00"
                    error={!!errors.amount}
                    helperText={errors.amount?.message}
                    {...register('amount')}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                      },
                      htmlInput: { step: '0.01', min: '0.01' },
                    }}
                  />
                </Grid2>
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Expense Date"
                    type="date"
                    fullWidth
                    error={!!errors.expenseDate}
                    helperText={errors.expenseDate?.message}
                    {...register('expenseDate')}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid2>
              </Grid2>

              <Grid2 container spacing={2}>
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.category}>
                        <InputLabel>Category</InputLabel>
                        <Select {...field} label="Category">
                          {EXPENSE_CATEGORIES.map((cat) => (
                            <MenuItem key={cat} value={cat}>
                              {cat}
                            </MenuItem>
                          ))}
                        </Select>
                        {errors.category && (
                          <FormHelperText>{errors.category.message}</FormHelperText>
                        )}
                      </FormControl>
                    )}
                  />
                </Grid2>

                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="paidById"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.paidById}>
                        <InputLabel>Paid By</InputLabel>
                        <Select {...field} label="Paid By">
                          {members.map((m) => (
                            <MenuItem key={m.id} value={m.id}>
                              <Stack direction="row" spacing={1.25} alignItems="center">
                                <Avatar
                                  sx={{
                                    width: 24,
                                    height: 24,
                                    bgcolor: m.avatarColor,
                                    fontSize: '0.7rem',
                                  }}
                                >
                                  {getInitials(m.name)}
                                </Avatar>
                                <span>{m.name}</span>
                              </Stack>
                            </MenuItem>
                          ))}
                        </Select>
                        {errors.paidById && (
                          <FormHelperText>{errors.paidById.message}</FormHelperText>
                        )}
                      </FormControl>
                    )}
                  />
                </Grid2>
              </Grid2>

              <Box>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="subtitle2" fontWeight={700}>
                    Split Among ({watchedParticipantIds.length}/{members.length})
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Button size="small" onClick={selectAllParticipants}>
                      Select All
                    </Button>
                    <Button size="small" color="inherit" onClick={clearParticipants}>
                      Clear
                    </Button>
                  </Stack>
                </Stack>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {members.map((member) => {
                    const selected = watchedParticipantIds.includes(member.id);
                    return (
                      <Chip
                        key={member.id}
                        clickable
                        onClick={() => toggleParticipant(member.id)}
                        avatar={
                          <Avatar sx={{ bgcolor: `${member.avatarColor} !important`, color: '#fff !important' }}>
                            {getInitials(member.name)}
                          </Avatar>
                        }
                        label={member.name}
                        icon={selected ? <CheckCircleRoundedIcon /> : undefined}
                        color={selected ? 'primary' : 'default'}
                        variant={selected ? 'filled' : 'outlined'}
                      />
                    );
                  })}
                </Stack>
                {errors.participantIds && (
                  <FormHelperText error sx={{ mt: 0.75 }}>
                    {errors.participantIds.message}
                  </FormHelperText>
                )}
              </Box>

              {totalCents > 0 && watchedParticipantIds.length > 0 && (
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    bgcolor: 'action.hover',
                    borderColor: splitError || remainingCents !== 0 ? 'error.main' : 'divider',
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1}
                    sx={{ mb: 1 }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption" fontWeight={700} color="primary.main">
                        {pinnedOrder.length > 0 ? 'CUSTOM SPLIT (EDITABLE)' : 'SPLIT BREAKDOWN (EDITABLE)'}
                      </Typography>
                      <Chip
                        size="small"
                        label={
                          remainingCents === 0 && !splitError
                            ? 'Balanced'
                            : remainingCents > 0
                              ? `Left: ${formatCurrency(fromCents(remainingCents))}`
                              : `Over: ${formatCurrency(fromCents(Math.abs(remainingCents)))}`
                        }
                        color={remainingCents === 0 && !splitError ? 'success' : 'error'}
                        variant="outlined"
                        sx={{ height: 20, fontSize: '0.68rem' }}
                      />
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      {(pinnedOrder.length > 0 || remainingCents !== 0 || splitError) && (
                        <Button
                          size="small"
                          startIcon={<RestartAltRoundedIcon fontSize="small" />}
                          onClick={handleResetEqualSplit}
                          sx={{ py: 0, minHeight: 24, fontSize: '0.75rem' }}
                        >
                          Reset Equal
                        </Button>
                      )}
                      <Typography variant="caption" color="text.secondary" className="tabular-nums">
                        Total: {formatCurrency(fromCents(totalCents))}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Divider sx={{ mb: 1.25 }} />

                  <Stack spacing={1}>
                    {watchedParticipantIds.map((pid) => {
                      const member = members.find((m) => m.id === pid);
                      const isEdited = pinnedOrder.includes(pid);
                      const isSingle = watchedParticipantIds.length === 1;
                      return (
                        <Stack
                          key={pid}
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          spacing={1.5}
                        >
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                            <Avatar
                              sx={{
                                width: 24,
                                height: 24,
                                bgcolor: member?.avatarColor,
                                fontSize: '0.68rem',
                                fontWeight: 700,
                              }}
                            >
                              {getInitials(member?.name)}
                            </Avatar>
                            <Typography variant="body2" noWrap fontWeight={isEdited ? 700 : 500}>
                              {member?.name}
                            </Typography>
                            {isEdited && !isSingle && (
                              <Chip
                                size="small"
                                label="Edited"
                                color="primary"
                                variant="outlined"
                                sx={{ height: 18, fontSize: '0.65rem' }}
                              />
                            )}
                          </Stack>

                          <TextField
                            size="small"
                            type="number"
                            disabled={isSingle}
                            value={shareInputs[pid] ?? fromCents(sharesCents[pid] ?? 0).toFixed(2)}
                            onChange={(e) => handleShareChange(pid, e.target.value)}
                            onBlur={() => handleShareBlur(pid)}
                            sx={{ width: 132, flexShrink: 0, bgcolor: 'background.paper', borderRadius: 1.5 }}
                            slotProps={{
                              input: {
                                startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                              },
                              htmlInput: {
                                step: '0.01',
                                min: '0',
                                max: fromCents(totalCents),
                                style: { textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
                              },
                            }}
                          />
                        </Stack>
                      );
                    })}
                  </Stack>

                  {splitError && (
                    <FormHelperText error sx={{ mt: 1 }}>
                      {splitError}
                    </FormHelperText>
                  )}
                </Paper>
              )}

              <TextField
                label="Notes (Optional)"
                fullWidth
                multiline
                minRows={2}
                placeholder="Any extra context (split details, receipt note...)"
                {...register('notes')}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isPending || members.length === 0}
          >
            {isPending ? 'Saving...' : isEditing ? 'Update Expense' : 'Add Expense'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
