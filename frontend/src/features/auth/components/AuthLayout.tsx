import * as React from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Container,
  IconButton,
  Paper,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import { useThemeMode } from '@/lib/themeContext';

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

export const AuthLayout = ({ title, subtitle, children }: AuthLayoutProps) => {
  const theme = useTheme();
  const { mode, toggleMode } = useThemeMode();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', lg: '1.05fr 1fr' },
        bgcolor: 'background.default',
      }}
    >
      {/* Left showcase panel */}
      <Box
        sx={{
          display: { xs: 'none', lg: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          position: 'relative',
          overflow: 'hidden',
          background:
            'linear-gradient(135deg, #312E81 0%, #4F46E5 52%, #0EA5E9 100%)',
          color: '#FFFFFF',
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2.5,
              bgcolor: 'rgba(255,255,255,0.18)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AccountBalanceWalletRoundedIcon />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
            SplitFlow
          </Typography>
        </Stack>

        <Box sx={{ maxWidth: 480 }}>
          <Chip
            icon={<AutoAwesomeRoundedIcon sx={{ color: '#A5F3FC !important', fontSize: 16 }} />}
            label="Zero-Loss Splitting & Debt Simplification"
            sx={{
              mb: 3,
              bgcolor: 'rgba(255,255,255,0.14)',
              color: '#F8FAFC',
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          />
          <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1.15, mb: 2 }}>
            Split expenses fairly. Settle in fewer transfers.
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.82)', mb: 4, fontSize: '1.05rem' }}>
            Track shared trips, dinners, and household bills with exact cent-level precision and
            instant settlement suggestions.
          </Typography>

          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 4,
              bgcolor: 'rgba(15, 23, 42, 0.35)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255,255,255,0.18)',
              color: '#FFFFFF',
            }}
          >
            <Typography
              variant="overline"
              sx={{ color: '#A5F3FC', fontWeight: 700, letterSpacing: 1.2 }}
            >
              Live Simplification Example
            </Typography>
            <Stack spacing={1.5} sx={{ mt: 1.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Rahul owes Amit ₹500 · Amit owes Rohit ₹500
                </Typography>
              </Stack>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2.5,
                  bgcolor: 'rgba(16, 185, 129, 0.2)',
                  border: '1px solid rgba(52, 211, 153, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography fontWeight={700}>Rahul</Typography>
                  <ArrowForwardRoundedIcon fontSize="small" />
                  <Typography fontWeight={700}>Rohit</Typography>
                </Stack>
                <Typography fontWeight={800} className="tabular-nums" sx={{ color: '#6EE7B7' }}>
                  ₹500.00
                </Typography>
              </Box>
            </Stack>
          </Paper>
        </Box>

        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>
          PostgreSQL + Prisma · Redis Cached Analytics · Material UI
        </Typography>
      </Box>

      {/* Right form panel */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          position: 'relative',
          py: 4,
        }}
      >
        <IconButton
          onClick={toggleMode}
          aria-label="Toggle color mode"
          sx={{
            position: 'absolute',
            top: 20,
            right: 20,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          {mode === 'dark' ? <LightModeRoundedIcon /> : <DarkModeRoundedIcon />}
        </IconButton>

        <Container maxWidth="xs">
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 3, display: { xs: 'flex', lg: 'none' } }}
          >
            <AccountBalanceWalletRoundedIcon color="primary" />
            <Typography variant="h6" fontWeight={800}>
              SplitFlow
            </Typography>
          </Stack>

          <Card>
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Typography variant="h5" sx={{ mb: 0.75 }}>
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                {subtitle}
              </Typography>
              {children}
            </CardContent>
          </Card>
        </Container>
      </Box>
    </Box>
  );
};
