import { useEffect, useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  SelectChangeEvent,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Toolbar,
  Typography,
  Paper,
  Chip,
  Alert,
  Stack,
} from '@mui/material';

const API_URL = 'http://4.224.186.213/evaluation-service/notifications';

const TYPE_OPTIONS = ['All', 'Event', 'Result', 'Placement'];

const PRIORITY_WEIGHTS: Record<string, number> = {
  Placement: 100,
  Result: 50,
  Event: 10,
};

interface NotificationItem {
  ID: string;
  Type: string;
  Message: string;
  Timestamp: string;
}

const notificationChipColor = (type: string) => {
  if (type === 'Placement') return 'success';
  if (type === 'Result') return 'primary';
  return 'default';
};

function parseNotifications(data: any): NotificationItem[] {
  if (!data) return [];
  if (Array.isArray(data)) {
    return data as NotificationItem[];
  }
  if (data.notifications && Array.isArray(data.notifications)) {
    return data.notifications as NotificationItem[];
  }
  return [];
}

function App() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [typeFilter, setTypeFilter] = useState('All');
  const [tab, setTab] = useState(0);
  const [authToken, setAuthToken] = useState('');
  const [lastFetched, setLastFetched] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    params.set('page', String(page));
    if (typeFilter !== 'All') {
      params.set('notification_type', typeFilter);
    }

    const headers = new Headers();
    if (authToken.trim()) {
      headers.set('Authorization', `Bearer ${authToken.trim()}`);
    }

    fetch(`${API_URL}?${params.toString()}`, { headers })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`API returned ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        setNotifications(parseNotifications(data));
      })
      .catch((err) => {
        console.error(err);
        setError('Unable to fetch notifications. Please try again later.');
      })
      .finally(() => {
        setLoading(false);
        setLastFetched(new Date().toLocaleString());
      });
  }, [limit, page, typeFilter, authToken]);

  const topNotifications = useMemo(() => {
    const sorted = [...notifications].sort((a, b) => {
      const weightA = PRIORITY_WEIGHTS[a.Type] ?? 0;
      const weightB = PRIORITY_WEIGHTS[b.Type] ?? 0;
      if (weightA !== weightB) return weightB - weightA;
      return new Date(b.Timestamp).getTime() - new Date(a.Timestamp).getTime();
    });
    return sorted.slice(0, 10);
  }, [notifications]);

  const stats = useMemo<Record<string, number>>(() => {
    const total = notifications.length;
    const countByType = TYPE_OPTIONS.slice(1).reduce((acc, type) => {
      acc[type] = notifications.filter((item) => item.Type === type).length;
      return acc;
    }, {} as Record<string, number>);
    return { total, ...countByType };
  }, [notifications]);

  const currentNotifications = useMemo(
    () =>
      notifications.map((notification) => ({
        ...notification,
        formattedTimestamp: new Date(notification.Timestamp).toLocaleString(),
      })),
    [notifications]
  );

  const authStatus = authToken.trim() ? 'Token loaded' : 'No token provided';

  return (
    <Box className="app-shell">
      <AppBar position="static" color="primary" elevation={4} sx={{ backdropFilter: 'blur(18px)' }}>
        <Toolbar sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700 }}>
              Notification Intelligence
            </Typography>
            <Typography variant="body2" color="inherit" sx={{ opacity: 0.85, maxWidth: 520 }}>
              Securely inspect notifications, filter by type, and surface the most important updates in a clean operational dashboard.
            </Typography>
          </Box>
          <Box display="flex" flexDirection={{ xs: 'column', sm: 'row' }} gap={2} alignItems="center">
            <Button
              color="secondary"
              variant="contained"
              href="http://4.224.186.213/evaluation-service/notifications"
              target="_blank"
              rel="noopener noreferrer"
              sx={{ textTransform: 'none' }}
            >
              Open Notifications Endpoint
            </Button>
            <Typography variant="body2" color="inherit" sx={{ opacity: 0.8, maxWidth: 380 }}>
              This endpoint requires a Bearer auth token and is intended for secured access.
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 6, mb: 6 }}>
        <Box sx={{ mb: 4 }}>
          <Typography variant="h3" gutterBottom sx={{ fontWeight: 700 }}>
            Notifications Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 680 }}>
            Monitor the latest notifications, filter by type, and review the top priority items in one polished experience.
          </Typography>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card className="dashboard-card" elevation={4}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Total loaded
                </Typography>
                <Typography variant="h3" component="div" sx={{ fontWeight: 700 }}>
                  {stats.total}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Current result count for the selected filters.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card className="dashboard-card" elevation={4}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Selected filter
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {typeFilter === 'All' ? 'All types' : typeFilter}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Page {page} · Limit {limit}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card className="dashboard-card" elevation={4}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Auth status
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {authStatus}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Use a valid token to access the protected endpoint.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card className="dashboard-card" elevation={4}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Last refresh
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {lastFetched ?? 'Not loaded yet'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Latest results from the notifications API.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 3, mb: 3 }} elevation={4}>
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
            Query controls
          </Typography>
          <Divider sx={{ mb: 3 }} />
          <Grid container spacing={2} alignItems="flex-start">
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel id="type-filter-label">Notification type</InputLabel>
                <Select
                  labelId="type-filter-label"
                  value={typeFilter}
                  label="Notification type"
                  onChange={(event) => setTypeFilter(event.target.value)}
                >
                  {TYPE_OPTIONS.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                label="Authorization token"
                type="password"
                value={authToken}
                onChange={(event) => setAuthToken(event.target.value)}
                helperText="Bearer token is required to retrieve protected notifications"
              />
            </Grid>
            <Grid item xs={6} sm={4} md={2}>
              <TextField
                fullWidth
                label="Page"
                type="number"
                value={page}
                onChange={(event) => setPage(Math.max(1, Number(event.target.value)))}
              />
            </Grid>
            <Grid item xs={6} sm={4} md={2}>
              <TextField
                fullWidth
                label="Limit"
                type="number"
                value={limit}
                onChange={(event) => setLimit(Math.max(1, Number(event.target.value)))}
              />
            </Grid>
            <Grid item xs={12} sm={4} md={2}>
              <Button fullWidth variant="contained" size="large" onClick={() => setPage(1)} disabled={loading}>
                {loading ? 'Loading...' : 'Load notifications'}
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {authToken.trim() === '' && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            No authorization token is configured. Set the token above to fetch protected notifications.
          </Alert>
        )}

        <Paper sx={{ p: 3, mb: 3 }} elevation={4}>
          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Notification views
            </Typography>
            <Tabs value={tab} onChange={(_, value) => setTab(value)} textColor="primary" indicatorColor="primary">
              <Tab label="All notifications" />
              <Tab label="Top priority" />
            </Tabs>
          </Box>

          {loading && (
            <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 3 }}>
              {error}
            </Alert>
          )}

          {!loading && !error && (
            <Box sx={{ mt: 2 }}>
              {tab === 0 ? (
                <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3, overflowX: 'auto' }}>
                  <Table sx={{ minWidth: 700 }} size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>ID</strong></TableCell>
                        <TableCell><strong>Type</strong></TableCell>
                        <TableCell><strong>Message</strong></TableCell>
                        <TableCell><strong>Timestamp</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {currentNotifications.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} align="center" sx={{ py: 5 }}>
                            No notifications available.
                          </TableCell>
                        </TableRow>
                      ) : (
                        currentNotifications.map((notification) => (
                          <TableRow key={notification.ID} hover>
                            <TableCell>{notification.ID}</TableCell>
                            <TableCell>
                              <Chip label={notification.Type} color={notificationChipColor(notification.Type)} size="small" />
                            </TableCell>
                            <TableCell sx={{ whiteSpace: 'normal', wordBreak: 'break-word', maxWidth: 420 }}>
                              {notification.Message}
                            </TableCell>
                            <TableCell>{notification.formattedTimestamp}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3, overflowX: 'auto' }}>
                  <Table sx={{ minWidth: 700 }} size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Rank</strong></TableCell>
                        <TableCell><strong>Type</strong></TableCell>
                        <TableCell><strong>Message</strong></TableCell>
                        <TableCell><strong>Timestamp</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {topNotifications.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} align="center" sx={{ py: 5 }}>
                            No priority notifications available.
                          </TableCell>
                        </TableRow>
                      ) : (
                        topNotifications.map((notification, index) => (
                          <TableRow key={notification.ID} hover>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>
                              <Chip label={notification.Type} color={notificationChipColor(notification.Type)} size="small" />
                            </TableCell>
                            <TableCell sx={{ whiteSpace: 'normal', wordBreak: 'break-word', maxWidth: 420 }}>
                              {notification.Message}
                            </TableCell>
                            <TableCell>{new Date(notification.Timestamp).toLocaleString()}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}
        </Paper>

        <Box display="flex" justifyContent="center" mt={2}>
          <Pagination count={10} page={page} onChange={(_, value) => setPage(value)} color="primary" />
        </Box>
      </Container>
    </Box>
  );
}

export default App;
