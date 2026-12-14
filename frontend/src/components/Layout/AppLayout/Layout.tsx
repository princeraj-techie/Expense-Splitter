import * as React from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { useLogout, useUser } from '@/lib/auth';
import { useThemeMode } from '@/lib/themeContext';
import { getInitials } from '@/lib/format';
import { ExpenseFormDialog } from '@/features/expenses';

const DRAWER_WIDTH = 240;

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/app', icon: <DashboardRoundedIcon fontSize="small" /> },
  { label: 'Expenses', path: '/app/expenses', icon: <ReceiptLongRoundedIcon fontSize="small" /> },
  { label: 'Members', path: '/app/members', icon: <GroupsRoundedIcon fontSize="small" /> },
];

export function AppShell() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const location = useLocation();
  const navigate = useNavigate();
  const user = useUser();
  const logout = useLogout();
  const { mode, toggleMode } = useThemeMode();

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [quickExpenseOpen, setQuickExpenseOpen] = React.useState(false);

  const handleLogout = () => {
    setAnchorEl(null);
    logout.mutate(undefined, {
      onSuccess: () => navigate('/auth/login'),
    });
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', px: 1.75, py: 2 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: 1, py: 0.5, mb: 2.5 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            background: 'linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 12px rgba(79, 70, 229, 0.28)',
          }}
        >
          <AccountBalanceWalletRoundedIcon fontSize="small" />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.15 }}>
            SplitFlow
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
            Expense Splitter
          </Typography>
        </Box>
      </Stack>

      <Typography
        variant="overline"
        sx={{
          px: 1.25,
          mb: 0.75,
          fontSize: '0.68rem',
          fontWeight: 700,
          letterSpacing: '0.08em',
          color: 'text.disabled',
          lineHeight: 1.5,
        }}
      >
        Menu
      </Typography>

      <List disablePadding sx={{ flex: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active =
            item.path === '/app'
              ? location.pathname === '/app' || location.pathname === '/app/'
              : location.pathname.startsWith(item.path);

          return (
            <ListItemButton
              key={item.path}
              component={RouterLink}
              to={item.path}
              selected={active}
              onClick={() => setMobileOpen(false)}
              sx={{
                flexGrow: 0,
                borderRadius: 2,
                px: 1.5,
                py: 1,
                mb: 0.5,
                minHeight: 42,
                transition: 'all 150ms ease',
                '&:hover': {
                  bgcolor: 'action.hover',
                },
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: '#FFFFFF',
                  boxShadow: '0 4px 12px rgba(79, 70, 229, 0.25)',
                  '& .MuiListItemIcon-root': { color: '#FFFFFF' },
                  '&:hover': { bgcolor: 'primary.dark' },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 32,
                  color: active ? '#FFFFFF' : 'text.secondary',
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  fontWeight: active ? 700 : 500,
                  fontSize: '0.875rem',
                  lineHeight: 1.3,
                }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ my: 1.5 }} />

      <Stack
        direction="row"
        alignItems="center"
        spacing={1.25}
        sx={{
          px: 1.25,
          py: 1,
          borderRadius: 2.5,
          bgcolor: 'action.hover',
        }}
      >
        <Avatar
          sx={{
            width: 32,
            height: 32,
            bgcolor: 'primary.main',
            fontSize: '0.75rem',
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {getInitials(user.data?.name)}
        </Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" fontWeight={700} noWrap sx={{ lineHeight: 1.25 }}>
            {user.data?.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ lineHeight: 1.25 }}>
            {user.data?.email}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {isDesktop ? (
          <Drawer
            variant="permanent"
            open
            sx={{
              '& .MuiDrawer-paper': {
                width: DRAWER_WIDTH,
                boxSizing: 'border-box',
                borderRight: `1px solid ${theme.palette.divider}`,
              },
            }}
          >
            {drawerContent}
          </Drawer>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              '& .MuiDrawer-paper': {
                width: DRAWER_WIDTH,
                boxSizing: 'border-box',
              },
            }}
          >
            {drawerContent}
          </Drawer>
        )}
      </Box>

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar
          position="sticky"
          elevation={0}
          color="inherit"
          sx={{
            bgcolor: 'background.paper',
            borderBottom: `1px solid ${theme.palette.divider}`,
          }}
        >
          <Toolbar sx={{ justifyContent: 'space-between', gap: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              {!isDesktop && (
                <IconButton onClick={() => setMobileOpen(true)} edge="start" aria-label="Open menu">
                  <MenuRoundedIcon />
                </IconButton>
              )}
              <Typography variant="subtitle1" fontWeight={700} sx={{ display: { md: 'none' } }}>
                SplitFlow
              </Typography>
            </Stack>

            <Stack direction="row" alignItems="center" spacing={1.25}>
              <Button
                variant="contained"
                size="small"
                startIcon={<AddRoundedIcon />}
                onClick={() => setQuickExpenseOpen(true)}
              >
                New Expense
              </Button>

              <Tooltip title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
                <IconButton
                  onClick={toggleMode}
                  sx={{ border: `1px solid ${theme.palette.divider}` }}
                >
                  {mode === 'dark' ? <LightModeRoundedIcon fontSize="small" /> : <DarkModeRoundedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>

              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ p: 0.25 }}>
                <Avatar
                  sx={{
                    width: 36,
                    height: 36,
                    bgcolor: 'primary.main',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                  }}
                >
                  {getInitials(user.data?.name)}
                </Avatar>
              </IconButton>

              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              >
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    {user.data?.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user.data?.email}
                  </Typography>
                </Box>
                <Divider />
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon>
                    <LogoutRoundedIcon fontSize="small" color="error" />
                  </ListItemIcon>
                  <Typography color="error.main" fontWeight={600}>
                    Sign out
                  </Typography>
                </MenuItem>
              </Menu>
            </Stack>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flex: 1,
            width: '100%',
            maxWidth: 1280,
            mx: 'auto',
            p: { xs: 2, sm: 3, md: 4 },
          }}
        >
          <Outlet />
        </Box>
      </Box>

      <ExpenseFormDialog
        open={quickExpenseOpen}
        onClose={() => setQuickExpenseOpen(false)}
      />
    </Box>
  );
}
