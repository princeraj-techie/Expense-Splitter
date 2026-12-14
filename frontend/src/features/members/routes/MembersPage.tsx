import * as React from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid2,
  IconButton,
  InputAdornment,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import GroupAddRoundedIcon from '@mui/icons-material/GroupAddRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { formatCurrency, getInitials } from '@/lib/format';
import { useDashboard } from '@/features/dashboard';
import { useDeleteMember, useMembers } from '../api/membersApi';
import { MemberFormDialog } from '../components/MemberFormDialog';
import { Member } from '../types';

export const MembersPage = () => {
  const membersQuery = useMembers();
  const dashboardQuery = useDashboard();
  const deleteMember = useDeleteMember();

  const [search, setSearch] = React.useState('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingMember, setEditingMember] = React.useState<Member | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Member | null>(null);

  const members = React.useMemo(
    () => membersQuery.data?.members ?? [],
    [membersQuery.data?.members],
  );
  const balancesMap = React.useMemo(() => {
    const map = new Map<string, { totalPaid: number; totalShare: number; netBalance: number; status: string }>();
    for (const b of dashboardQuery.data?.balances ?? []) {
      map.set(b.memberId, b);
    }
    return map;
  }, [dashboardQuery.data?.balances]);

  const filteredMembers = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(term) ||
        (m.email && m.email.toLowerCase().includes(term)),
    );
  }, [members, search]);

  const handleOpenAdd = () => {
    setEditingMember(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (member: Member) => {
    setEditingMember(member);
    setDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteMember.mutate(deleteTarget.id, {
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
          <Typography variant="h4">Members</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage people in your expense group. Members linked to expenses are protected from deletion.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={handleOpenAdd}
        >
          Add Member
        </Button>
      </Stack>

      <Card>
        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            justifyContent="space-between"
          >
            <TextField
              size="small"
              placeholder="Search members by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: { sm: 320 } }}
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
            <Chip
              label={`${members.length} ${members.length === 1 ? 'Member' : 'Members'}`}
              color="primary"
              variant="outlined"
            />
          </Stack>
        </CardContent>
      </Card>

      {membersQuery.isError && (
        <Alert severity="error">Failed to load members. Please try refreshing.</Alert>
      )}

      {membersQuery.isLoading ? (
        <Grid2 container spacing={2.5}>
          {[1, 2, 3, 4].map((item) => (
            <Grid2 key={item} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Card>
                <CardContent>
                  <Skeleton variant="circular" width={48} height={48} />
                  <Skeleton variant="text" width="60%" sx={{ mt: 1.5 }} />
                  <Skeleton variant="text" width="40%" />
                </CardContent>
              </Card>
            </Grid2>
          ))}
        </Grid2>
      ) : filteredMembers.length === 0 ? (
        <Card>
          <CardContent sx={{ py: 7, textAlign: 'center' }}>
            <GroupAddRoundedIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
            <Typography variant="h6">
              {members.length === 0 ? 'No members yet' : 'No matching members'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              {members.length === 0
                ? 'Add your friends or roommates first so you can split expenses among them.'
                : 'Try adjusting your search query.'}
            </Typography>
            {members.length === 0 && (
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={handleOpenAdd}>
                Add Your First Member
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Grid2 container spacing={2.5}>
          {filteredMembers.map((member) => {
            const balance = balancesMap.get(member.id);
            const net = balance?.netBalance ?? 0;

            return (
              <Grid2 key={member.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <Card
                  sx={{
                    height: '100%',
                    transition: 'transform 0.15s ease, border-color 0.15s ease',
                    '&:hover': { borderColor: 'primary.main', transform: 'translateY(-2px)' },
                  }}
                >
                  <CardContent sx={{ p: 2.75 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Stack direction="row" spacing={1.75} alignItems="center" sx={{ minWidth: 0 }}>
                        <Avatar
                          sx={{
                            width: 46,
                            height: 46,
                            bgcolor: member.avatarColor,
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(member.name)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle1" fontWeight={700} noWrap>
                            {member.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {member.email || 'No email provided'}
                          </Typography>
                        </Box>
                      </Stack>

                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Edit member">
                          <IconButton size="small" onClick={() => handleOpenEdit(member)}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip
                          title={
                            member.isLinkedToExpense
                              ? 'Linked to expenses — cannot delete'
                              : 'Delete member'
                          }
                        >
                          <span>
                            <IconButton
                              size="small"
                              color={member.isLinkedToExpense ? 'default' : 'error'}
                              disabled={member.isLinkedToExpense}
                              onClick={() => setDeleteTarget(member)}
                            >
                              {member.isLinkedToExpense ? (
                                <LockOutlinedIcon fontSize="small" />
                              ) : (
                                <DeleteOutlineRoundedIcon fontSize="small" />
                              )}
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{
                        mt: 2.5,
                        pt: 2,
                        borderTop: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Net Balance
                        </Typography>
                        <Typography
                          variant="subtitle1"
                          fontWeight={800}
                          className="tabular-nums"
                          color={
                            net > 0 ? 'success.main' : net < 0 ? 'error.main' : 'text.primary'
                          }
                        >
                          {net > 0 ? `+${formatCurrency(net)}` : formatCurrency(net)}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1}>
                        <Chip
                          size="small"
                          label={`Paid ${member.paidExpenseCount}`}
                          variant="outlined"
                        />
                        <Chip
                          size="small"
                          label={`Splits ${member.participatedExpenseCount}`}
                          variant="outlined"
                        />
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid2>
            );
          })}
        </Grid2>
      )}

      <MemberFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        member={editingMember}
      />

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Member</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to remove <strong>{deleteTarget?.name}</strong> from your group?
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
            disabled={deleteMember.isPending}
          >
            {deleteMember.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};
