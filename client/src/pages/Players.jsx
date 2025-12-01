import React, { useEffect, useRef, useState } from 'react';
import { playersAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { 
  Search, 
  Filter, 
  Users, 
  Trophy, 
  Target,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit,
  Trash2
} from 'lucide-react';
import toast from 'react-hot-toast';

const Players = () => {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    team: '',
    role: '',
    page: 1,
    limit: 20
  });
  const [pagination, setPagination] = useState({});
  const [teams, setTeams] = useState([]);
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [teamOpen, setTeamOpen] = useState(false);
  const teamDdRef = useRef(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [perfLoading, setPerfLoading] = useState(false);
  const [perfData, setPerfData] = useState(null); // { name, team, innings: [], summary }
  const cacheRef = useRef({});

  const { isAdmin } = useAuth();

  const roles = ['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'];

  // Hydrate cache and state once on mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('playersPageCache');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') cacheRef.current = parsed;
      }
      const stateRaw = sessionStorage.getItem('playersPageState');
      if (stateRaw) {
        const st = JSON.parse(stateRaw);
        if (st?.filters) setFilters(st.filters);
        if (Array.isArray(st?.selectedTeams)) setSelectedTeams(st.selectedTeams);
      }
    } catch {}
    loadPlayers();
    loadTeams();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.page]);

  // Load recent performance when opening the preview modal
  useEffect(() => {
    const loadPerf = async () => {
      if (!showPlayerModal || !selectedPlayer) {
        setPerfData(null);
        return;
      }
      try {
        setPerfLoading(true);
        const res = await playersAPI.getPerformance({ name: selectedPlayer.name, team: selectedPlayer.team, limit: 8 });
        setPerfData(res?.data?.data || null);
      } catch (e) {
        setPerfData(null);
      } finally {
        setPerfLoading(false);
      }
    };
    loadPerf();
  }, [showPlayerModal, selectedPlayer]);

  // KPIs for header tiles in the modal
  const avgBallsFaced = perfData?.innings?.length ? Number((perfData.innings.reduce((a, v) => a + (Number(v.balls) || 0), 0) / perfData.innings.length).toFixed(2)) : 0;
  const roleNorm = String(selectedPlayer?.role || '').trim().toLowerCase();
  const isBowler = roleNorm.includes('bowl');
  const isAllRounder = roleNorm.includes('all');
  const kpi = isBowler
    ? {
        bowlAverage: perfData?.summary?.bowlAverage ?? 0,
        bowlStrikeRate: perfData?.summary?.bowlStrikeRate ?? 0,
        economy: perfData?.summary?.economy ?? (selectedPlayer?.economy || 0),
        dotBallPercent: perfData?.summary?.dotBallPercent ?? 0,
      }
    : isAllRounder
    ? {
        average: perfData?.summary?.average ?? (selectedPlayer?.average || 0),
        strikeRate: perfData?.summary?.strikeRate ?? (selectedPlayer?.strikeRate || 0),
        economy: perfData?.summary?.economy ?? (selectedPlayer?.economy || 0),
        bowlStrikeRate: perfData?.summary?.bowlStrikeRate ?? 0,
      }
    : {
        average: perfData?.summary?.average ?? (selectedPlayer?.average || 0),
        strikeRate: perfData?.summary?.strikeRate ?? (selectedPlayer?.strikeRate || 0),
        avgBallsFaced: avgBallsFaced,
        boundaryPercent: perfData?.summary?.boundaryPercent ?? (selectedPlayer?.boundaryPercent || 0),
      };

  // Rows for the recent performance list
  const perfRows = isBowler
    ? [
        { label: 'Bowling AVG.', key: 'bowlAverage', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Bowling S/R', key: 'bowlStrikeRate', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Economy', key: 'economy', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Dot ball %', key: 'dotBallPercent', fmt: (v) => `${(v ?? 0).toFixed(2)}%` },
      ]
    : isAllRounder
    ? [
        // We'll render in two groups below; keep order convenient
        { label: 'Batting AVG.', key: 'cumAverage', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Batting S/R', key: 'sr', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Economy', key: 'economy', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Bowling S/R', key: 'bowlStrikeRate', fmt: (v) => (v ?? 0).toFixed(2) },
      ]
    : [
        { label: 'Batting AVG.', key: 'cumAverage', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Batting S/R', key: 'sr', fmt: (v) => (v ?? 0).toFixed(2) },
        { label: 'Avg Balls Faced', key: 'balls', fmt: (v) => (v ?? 0).toFixed(0) },
        { label: 'Boundary %', key: 'boundaryPercent', fmt: (v) => `${(v ?? 0).toFixed(2)}%` },
      ];

  const loadPlayers = async () => {
    setLoading(true);
    try {
      const teamParam = selectedTeams.length ? selectedTeams.join(',') : undefined;
      const cacheKey = JSON.stringify({
        search: filters.search || '',
        team: (selectedTeams.slice().sort().join(',') || ''),
        role: filters.role || '',
        page: filters.page,
        limit: filters.limit,
      });

      // Serve cached data immediately if present
      const cached = cacheRef.current[cacheKey];
      if (cached) {
        setPlayers(cached.players || []);
        setPagination(cached.pagination || {});
      }

      const response = await playersAPI.getAll({ ...filters, team: teamParam });
      if (response.data.success) {
        const pl = response.data.data.players;
        const pg = response.data.data.pagination;
        setPlayers(pl);
        setPagination(pg);
        cacheRef.current[cacheKey] = { players: pl, pagination: pg, ts: Date.now() };
        try { sessionStorage.setItem('playersPageCache', JSON.stringify(cacheRef.current)); } catch {}
      }
    } catch (error) {
      console.error('Failed to load players:', error);
      toast.error('Failed to load players');
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async () => {
    try {
      const response = await playersAPI.getTeams();
      if (response.data.success) {
        setTeams(response.data.data.teams);
      }
    } catch (error) {
      console.error('Failed to load teams:', error);
    }
  };

  const handleSearch = () => {
    setFilters({ ...filters, page: 1 });
    loadPlayers();
  };

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value, page: 1 };
    setFilters(next);
    try { sessionStorage.setItem('playersPageState', JSON.stringify({ filters: next, selectedTeams })); } catch {}
  };

  // Close team dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (!teamOpen) return;
      if (teamDdRef.current && !teamDdRef.current.contains(e.target)) {
        setTeamOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [teamOpen]);

  // Persist selectedTeams separately when changed
  useEffect(() => {
    try { sessionStorage.setItem('playersPageState', JSON.stringify({ filters, selectedTeams })); } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTeams]);

  const handlePageChange = (newPage) => {
    const next = { ...filters, page: newPage };
    setFilters(next);
    try { sessionStorage.setItem('playersPageState', JSON.stringify({ filters: next, selectedTeams })); } catch {}
  };

  const viewPlayer = (player) => {
    setSelectedPlayer(player);
    setShowPlayerModal(true);
  };

  const deletePlayer = async (playerId) => {
    if (!window.confirm('Are you sure you want to delete this player?')) {
      return;
    }

    try {
      await playersAPI.delete(playerId);
      toast.success('Player deleted successfully');
      loadPlayers();
    } catch (error) {
      console.error('Failed to delete player:', error);
      toast.error('Failed to delete player');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Players Database</h1>
          <p className="text-dark-400 mt-2">Browse and analyze player statistics</p>
        </div>
        {isAdmin() && (
          <button className="btn-primary">
            <Users className="h-4 w-4 mr-2" />
            Add Player
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search players..."
              className="input pl-10 w-full"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>

          <div className="relative" ref={teamDdRef}>
            <button
              type="button"
              onClick={() => setTeamOpen(v => !v)}
              className="input !py-2 flex items-center justify-between w-full"
            >
              <span className="text-sm text-white">{selectedTeams.length ? `${selectedTeams.length} team(s) selected` : 'Filter by teams'}</span>
              <span className="text-dark-300">▾</span>
            </button>
            {teamOpen && (
              <div className="absolute z-20 mt-2 w-72 max-h-64 overflow-auto bg-dark-800 border border-dark-700 rounded-md shadow-lg p-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-dark-300">Choose teams</div>
                  {selectedTeams.length > 0 && (
                    <button className="text-xs text-yellow-300 hover:text-yellow-200" onClick={() => setSelectedTeams([])}>Clear</button>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  {teams.map((t) => {
                    const checked = selectedTeams.includes(t);
                    return (
                      <label key={t} className="inline-flex items-center gap-2 px-2 py-1 rounded hover:bg-dark-700 cursor-pointer">
                        <input
                          type="checkbox"
                          className="accent-yellow-400"
                          checked={checked}
                          onChange={() => setSelectedTeams(prev => checked ? prev.filter(x => x !== t) : [...prev, t])}
                        />
                        <span className="text-sm text-white">{t}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <select
            className="input w-full"
            value={filters.role}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All Roles</option>
            {roles.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>

          <button onClick={handleSearch} className="btn-primary w-full">
            <Filter className="h-4 w-4 mr-2" />
            Apply Filters
          </button>
        </div>
      </div>

      {/* Players Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="spinner"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">
                    Player
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">
                    Team
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">
                    Stats
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">
                    Performance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700">
                {players.map((player) => (
                  <tr key={player._id} className="hover:bg-dark-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-white">
                            {player.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-white">{player.name}</div>
                          <div className="text-sm text-dark-400">{player.battingStyle}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                        {player.team}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-dark-300">
                      {player.role}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-dark-300">
                      <div className="space-y-1">
                        <div className="flex items-center">
                          <Target className="h-3 w-3 text-green-400 mr-1" />
                          <span>{player.runs || 0} runs</span>
                        </div>
                        <div className="flex items-center">
                          <Trophy className="h-3 w-3 text-yellow-400 mr-1" />
                          <span>{player.wickets || 0} wickets</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-dark-300">
                      <div className="space-y-1">
                        <div>Avg: {player.average?.toFixed(1) || 0}</div>
                        <div>SR: {player.strikeRate?.toFixed(1) || 0}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => viewPlayer(player)}
                          className="text-primary-400 hover:text-primary-300"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {isAdmin() && (
                          <>
                            <button className="text-yellow-400 hover:text-yellow-300">
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deletePlayer(player._id)}
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.total > 0 && (
          <div className="bg-dark-700 px-6 py-3 flex items-center justify-between">
            <div className="text-sm text-dark-300">
              Showing {((pagination.current - 1) * filters.limit) + 1} to{' '}
              {Math.min(pagination.current * filters.limit, pagination.totalPlayers)} of{' '}
              {pagination.totalPlayers} players
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.current - 1)}
                disabled={pagination.current <= 1}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm text-dark-300">
                Page {pagination.current} of {pagination.total}
              </span>
              <button
                onClick={() => handlePageChange(pagination.current + 1)}
                disabled={pagination.current >= pagination.total}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Player Detail Modal */}
      {showPlayerModal && selectedPlayer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-dark-800 rounded-lg w-full max-w-4xl max-h-[85vh] overflow-y-auto">
            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white">{selectedPlayer.name}</h3>
                <button
                  onClick={() => setShowPlayerModal(false)}
                  className="text-dark-400 hover:text-white"
                >
                  ×
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="col-span-1 space-y-3">
                  <div className="text-sm text-dark-300">Basic Info</div>
                  <div className="space-y-2 text-sm text-dark-200">
                    <div>Team: {selectedPlayer.team}</div>
                    <div>Role: {selectedPlayer.role}</div>
                    <div>Batting: {selectedPlayer.battingStyle || '-'}</div>
                    <div>Bowling: {selectedPlayer.bowlingStyle || '-'}</div>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {isBowler ? (
                      <>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.bowlAverage || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Bowling Average</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.bowlStrikeRate || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Bowling S/R</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.economy || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Economy</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.dotBallPercent || 0).toFixed(2)}%</div>
                          <div className="text-xs text-dark-300 mt-1">Dot ball %</div>
                        </div>
                      </>
                    ) : isAllRounder ? (
                      <>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.average || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Batting Avg</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.strikeRate || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Strike rate</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.economy || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Economy</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.bowlStrikeRate || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Bowling S/R</div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.average || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Batting Avg</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.strikeRate || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Strike rate</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.avgBallsFaced || 0).toFixed(2)}</div>
                          <div className="text-xs text-dark-300 mt-1">Average Balls Faced</div>
                        </div>
                        <div className="bg-dark-900 rounded-md p-3 text-center">
                          <div className="text-2xl font-semibold text-yellow-400">{Number(kpi.boundaryPercent || 0).toFixed(2)}%</div>
                          <div className="text-xs text-dark-300 mt-1">Boundary %</div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                {isAllRounder ? (
                  <div className="space-y-6">
                    <div>
                      <div className="text-sm text-dark-300 mb-2">Batting Performance</div>
                      {perfLoading ? (
                        <div className="text-sm text-dark-400">Loading…</div>
                      ) : perfData?.innings?.length ? (
                        <div className="space-y-4">
                          {perfRows.filter(r => ['cumAverage','sr'].includes(r.key)).map((row) => (
                            <div key={row.key} className="bg-dark-900 rounded-md p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="bg-yellow-500/20 text-yellow-300 text-xs px-2 py-1 rounded-md w-36 text-center">{row.label}</div>
                                <div className="text-xs text-dark-300">Recent</div>
                              </div>
                              <div className="overflow-x-auto">
                                <div className="min-w-max grid grid-rows-2 gap-y-1">
                                  <div className="flex gap-6 text-xs text-dark-200">
                                    {perfData.innings.map((m, idx) => (
                                      <div key={idx} className="w-28 truncate">{m.match || m.match_id}</div>
                                    ))}
                                  </div>
                                  <div className="flex gap-6 text-sm text-white">
                                    {perfData.innings.map((m, idx) => (
                                      <div key={idx} className="w-28">
                                        {row.fmt(m[row.key])}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-dark-400">No recent performance found.</div>
                      )}
                    </div>

                    <div>
                      <div className="text-sm text-dark-300 mb-2">Bowling Performance</div>
                      {perfLoading ? (
                        <div className="text-sm text-dark-400">Loading…</div>
                      ) : perfData?.innings?.length ? (
                        <div className="space-y-4">
                          {perfRows.filter(r => ['economy','bowlStrikeRate'].includes(r.key)).map((row) => (
                            <div key={row.key} className="bg-dark-900 rounded-md p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="bg-yellow-500/20 text-yellow-300 text-xs px-2 py-1 rounded-md w-36 text-center">{row.label}</div>
                                <div className="text-xs text-dark-300">Recent</div>
                              </div>
                              <div className="overflow-x-auto">
                                <div className="min-w-max grid grid-rows-2 gap-y-1">
                                  <div className="flex gap-6 text-xs text-dark-200">
                                    {perfData.innings.map((m, idx) => (
                                      <div key={idx} className="w-28 truncate">{m.match || m.match_id}</div>
                                    ))}
                                  </div>
                                  <div className="flex gap-6 text-sm text-white">
                                    {perfData.innings.map((m, idx) => (
                                      <div key={idx} className="w-28">
                                        {row.fmt(m[row.key])}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-dark-400">No recent performance found.</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="text-sm text-dark-300 mb-2">{isBowler ? 'Bowling Performance' : 'Batting Performance'}</div>
                    {perfLoading ? (
                      <div className="text-sm text-dark-400">Loading…</div>
                    ) : perfData?.innings?.length ? (
                      <div className="space-y-4">
                        {perfRows.map((row) => (
                          <div key={row.key} className="bg-dark-900 rounded-md p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="bg-yellow-500/20 text-yellow-300 text-xs px-2 py-1 rounded-md w-36 text-center">{row.label}</div>
                              <div className="text-xs text-dark-300">Recent</div>
                            </div>
                            <div className="overflow-x-auto">
                              <div className="min-w-max grid grid-rows-2 gap-y-1">
                                <div className="flex gap-6 text-xs text-dark-200">
                                  {perfData.innings.map((m, idx) => (
                                    <div key={idx} className="w-28 truncate">{m.match || m.match_id}</div>
                                  ))}
                                </div>
                                <div className="flex gap-6 text-sm text-white">
                                  {perfData.innings.map((m, idx) => (
                                    <div key={idx} className="w-28">
                                      {row.fmt(m[row.key])}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-dark-400">No recent performance found.</div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Players;
