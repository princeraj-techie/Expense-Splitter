import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { getInitials } from '@/lib/format';
import { Member } from '../types';
import { useCreateMember, useUpdateMember } from '../api/membersApi';

const COLOR_SWATCHES = [
  '#4F46E5',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
  '#F97316',
];

const memberSchema = z.object({
  name: z.string().trim().min(1, 'Member name is required').max(120),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

type MemberFormValues = z.infer<typeof memberSchema>;

interface MemberFormDialogProps {
  open: boolean;
  onClose: () => void;
  member?: Member | null;
}

export const MemberFormDialog = ({ open, onClose, member }: MemberFormDialogProps) => {
  const isEditing = !!member;
  const createMember = useCreateMember();
  const updateMember = useUpdateMember();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      name: '',
      email: '',
      avatarColor: COLOR_SWATCHES[0],
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        name: member?.name ?? '',
        email: member?.email ?? '',
        avatarColor: member?.avatarColor ?? COLOR_SWATCHES[0],
      });
    }
  }, [open, member, reset]);

  const watchedName = watch('name');
  const watchedColor = watch('avatarColor');

  const isPending = createMember.isPending || updateMember.isPending;

  const onSubmit = (values: MemberFormValues) => {
    const payload = {
      name: values.name.trim(),
      email: values.email?.trim() ? values.email.trim() : null,
      avatarColor: values.avatarColor,
    };

    if (isEditing && member) {
      updateMember.mutate(
        { memberId: member.id, data: payload },
        { onSuccess: () => onClose() },
      );
    } else {
      createMember.mutate(payload, { onSuccess: () => onClose() });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle sx={{ pb: 1 }}>
          {isEditing ? 'Edit Member' : 'Add Group Member'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Avatar
                sx={{
                  width: 52,
                  height: 52,
                  bgcolor: watchedColor,
                  fontWeight: 700,
                  fontSize: '1.1rem',
                }}
              >
                {getInitials(watchedName || 'Member')}
              </Avatar>
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>
                  {watchedName.trim() || 'New Member'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Pick a badge color for quick recognition
                </Typography>
              </Box>
            </Stack>

            <TextField
              label="Member Name"
              fullWidth
              autoFocus
              placeholder="e.g. Rahul Sharma"
              error={!!errors.name}
              helperText={errors.name?.message}
              {...register('name')}
            />

            <TextField
              label="Email (Optional)"
              fullWidth
              placeholder="rahul@example.com"
              error={!!errors.email}
              helperText={errors.email?.message}
              {...register('email')}
            />

            <Box>
              <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                Avatar Accent
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {COLOR_SWATCHES.map((color) => {
                  const selected = watchedColor === color;
                  return (
                    <Box
                      key={color}
                      onClick={() => setValue('avatarColor', color)}
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        bgcolor: color,
                        cursor: 'pointer',
                        border: selected ? '3px solid' : '2px solid transparent',
                        borderColor: selected ? 'text.primary' : 'transparent',
                        transition: 'transform 0.15s ease',
                        '&:hover': { transform: 'scale(1.1)' },
                      }}
                    />
                  );
                })}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isPending}>
            {isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Member'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
