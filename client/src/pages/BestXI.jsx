import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playersAPI } from '../utils/api';
import { Users, Plus, X, Search, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

export default function BestXI() {
  const [filters, setFilters] = useState({ search: '', role: '', page: 1, limit: 20 });
  const [teams, setTeams] = useState([]);
  const [teamOpen, setTeamOpen] = useState(false);
  const teamDdRef = useRef(null);
  const [selectedTeams, setSelectedTeams] = useState([]); // max 2
  const [loading, setLoading] = useState(false);
  const [players, setPlayers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [selectedXI, setSelectedXI] = useState([]); // [{name, team, role}]
  const [perf, setPerf] = useState(null);
  const hydratedRef = useRef(false);
  const cacheRef = useRef({});

  const roles = ['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'];

  // Hydrate state from sessionStorage
  useEffect(() => {
    try {
      const rawState = sessionStorage.getItem('bestXIState');
      if (rawState) {
        const st = JSON.parse(rawState);
        if (st?.filters) setFilters(st.filters);
        if (Array.isArray(st?.selectedTeams)) setSelectedTeams(st.selectedTeams);
        if (Array.isArray(st?.selectedXI)) setSelectedXI(st.selectedXI);
      }
      const rawCache = sessionStorage.getItem('bestXICache');
      if (rawCache) cacheRef.current = JSON.parse(rawCache) || {};
    } catch {}
    hydratedRef.current = true;
  }, []);

  // Persist state
  useEffect(() => {
    if (!hydratedRef.current) return;
    try { sessionStorage.setItem('bestXIState', JSON.stringify({ filters, selectedTeams, selectedXI })); } catch {}
  }, [filters, selectedTeams, selectedXI]);

  useEffect(() => {
    loadTeams();
  }, []);

  useEffect(() => {
    loadPlayers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.page]);

  const loadTeams = async () => {
    try {
      const res = await playersAPI.getTeams();
      setTeams(res?.data?.data?.teams || []);
    } catch {}
  };

  const loadPlayers = async () => {
    setLoading(true);
    try {
      const teamParam = selectedTeams.length ? selectedTeams.join(',') : undefined;
      const response = await playersAPI.getAll({ ...filters, team: teamParam });
      if (response.data.success) {
        setPlayers(response.data.data.players);
        setPagination(response.data.data.pagination);
      }
    } catch (e) {
      toast.error('Failed to load players');
    } finally {
      setLoading(false);
    }
  };

  // Recompute team performance whenever XI changes
  useEffect(() => {
    computeTeamPerformance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedXI]);

  const computeTeamPerformance = async () => {
    const XI_COUNT = 11;
    if (!selectedXI.length) { setPerf(null); return; }
    try {
      const pairs = selectedXI.map(p => ({ name: p.name, team: p.team }));
      const res = await playersAPI.getMetricsByPairs(pairs);
      const items = res?.data?.data?.items || [];
      const map = new Map(items.map(m => [`${(m.name||'').trim().toLowerCase()}__${(m.team||'').trim().toLowerCase()}`, m]));
      const values = selectedXI.map(p => {
        const m = map.get(`${p.name.trim().toLowerCase()}__${p.team.trim().toLowerCase()}`) || {};
        const bat = m.batting || {};
        const bowl = m.bowling || {};
        const avgBallsFaced = (bat.innings || 0) > 0 ? (bat.balls || 0) / bat.innings : 0;
        return {
          battingAverage: Number(bat.average || 0),
          strikeRate: Number(bat.strikeRate || 0),
          avgBallsFaced: Number(avgBallsFaced || 0),
          bowlAverage: Number(bowl.average || 0),
          bowlStrikeRate: Number(bowl.strikeRate || 0),
          economy: Number(bowl.economy || 0),
          dotBallPercent: Number(bowl.dotBallPercent || 0),
        };
      });
      const sum = (k) => values.reduce((s, v) => s + (Number.isFinite(v[k]) ? v[k] : 0), 0);
      const perfObj = {
        battingAverage: Number((sum('battingAverage') / XI_COUNT).toFixed(2)),
        strikeRate: Number((sum('strikeRate') / XI_COUNT).toFixed(2)),
        avgBallsFaced: Number((sum('avgBallsFaced') / XI_COUNT).toFixed(2)),
        bowlAverage: Number((sum('bowlAverage') / XI_COUNT).toFixed(2)),
        bowlStrikeRate: Number((sum('bowlStrikeRate') / XI_COUNT).toFixed(2)),
        economy: Number((sum('economy') / XI_COUNT).toFixed(2)),
        dotBallPercent: Number((sum('dotBallPercent') / XI_COUNT).toFixed(2)),
      };
      setPerf(perfObj);
    } catch (e) {
      // Fail silently but keep UI responsive
    }
  };

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value, page: 1 };
    setFilters(next);
  };

  const toggleTeam = (t) => {
    const exists = selectedTeams.includes(t);
    if (exists) {
      setSelectedTeams(prev => prev.filter(x => x !== t));
      return;
    }
    if (selectedTeams.length >= 2) {
      toast.error('Select at most 2 teams');
      return;
    }
    setSelectedTeams(prev => [...prev, t]);
  };

  // Close team dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (!teamOpen) return;
      if (teamDdRef.current && !teamDdRef.current.contains(e.target)) setTeamOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [teamOpen]);

  const addToXI = (p) => {
    if (selectedXI.length >= 11) { toast.error('You already selected 11 players'); return; }
    const key = `${p.name}__${p.team}`;
    if (selectedXI.find(x => `${x.name}__${x.team}` === key)) return;
    const teamCount = selectedXI.filter(x => x.team === p.team).length;
    if (teamCount >= 7) { toast.error('You can pick at most 7 players from a single team'); return; }
    setSelectedXI(prev => [...prev, { name: p.name, team: p.team, role: p.role }]);
  };

  const removeFromXI = (p) => {
    const key = `${p.name}__${p.team}`;
    setSelectedXI(prev => prev.filter(x => `${x.name}__${x.team}` !== key));
  };

  const displayed = useMemo(() => players, [players]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <Users className="h-12 w-12 text-primary-500" />
        </div>
        <h1 className="text-3xl font-bold text-white">Best XI (Manual Selection)</h1>
        <p className="text-dark-400 max-w-2xl mx-auto">
          Search and pick your best XI. Team Performance averages are computed over 11 players.
        </p>
      </div>

      {/* Filters */}
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-dark-200 mb-2">Search</label>
            <div className="relative">
              <input
                className="input pr-10"
                placeholder="Search by player or team"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
              <Search className="h-4 w-4 text-dark-400 absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-dark-200 mb-2">Role</label>
            <select
              className="input"
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
            >
              <option value="">All</option>
              {roles.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="relative" ref={teamDdRef}>
            <label className="block text-sm font-medium text-dark-200 mb-2">Team (max 2)</label>
            <button type="button" onClick={() => setTeamOpen(v => !v)} className="input !py-2 flex items-center justify-between w-full">
              <span className="text-sm text-white">{selectedTeams.length ? `${selectedTeams.length} team(s) selected` : 'Select teams'}</span>
              <span className="text-dark-300">▾</span>
            </button>
            {teamOpen && (
              <div className="absolute z-20 mt-2 w-full max-h-64 overflow-auto bg-dark-800 border border-dark-700 rounded-md shadow-lg p-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-dark-300">Choose up to 2 teams</div>
                  {selectedTeams.length > 0 && (
                    <button className="text-xs text-yellow-300 hover:text-yellow-200" onClick={() => setSelectedTeams([])}>Clear</button>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  {teams.map((t) => {
                    const checked = selectedTeams.includes(t);
                    return (
                      <label key={t} className="inline-flex items-center gap-2 px-2 py-1 rounded hover:bg-dark-700 cursor-pointer">
                        <input type="checkbox" className="accent-yellow-400" checked={checked} onChange={() => toggleTeam(t)} />
                        <span className="text-sm text-white">{t}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="flex items-end">
            <button onClick={loadPlayers} className="btn-primary w-full flex items-center justify-center">
              <Filter className="h-4 w-4 mr-2" />
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      {/* Selected XI */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Selected XI</h2>
          <div className="text-sm text-dark-300">{selectedXI.length}/11 selected</div>
        </div>
        {selectedXI.length === 0 ? (
          <div className="text-dark-400">No players selected yet.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {selectedXI.map((p) => (
              <div key={`${p.name}__${p.team}`} className="p-3 rounded border border-dark-700 bg-dark-800 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">{p.name}</div>
                  <div className="text-xs text-dark-400">{p.team} • {p.role || '-'}</div>
                </div>
                <button className="text-red-300 hover:text-red-200" onClick={() => removeFromXI(p)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Team Performance Bar */}
        <div className="mt-6">
          <div className="rounded-lg bg-yellow-500/80 text-black px-4 py-3">
            <div className="flex items-center gap-6 flex-wrap">
              <div className="font-semibold whitespace-nowrap mr-2">Team Performance</div>
              <div className="flex items-center gap-2"><div className="text-2xl font-bold tabular-nums">{(perf?.battingAverage || 0).toFixed(2)}</div><div className="text-xs">Batting Avg</div></div>
              <div className="flex items-center gap-2"><div className="text-2xl font-bold tabular-nums">{(perf?.strikeRate || 0).toFixed(2)}</div><div className="text-xs">Strike rate</div></div>
              <div className="flex items-center gap-2"><div className="text-2xl font-bold tabular-nums">{(perf?.avgBallsFaced || 0).toFixed(2)}</div><div className="text-xs">Average Balls Faced</div></div>
              <div className="flex items-center gap-2"><div className="text-2xl font-bold tabular-nums">{(perf?.bowlAverage || 0).toFixed(2)}</div><div className="text-xs">Bowling Avg</div></div>
              <div className="flex items-center gap-2"><div className="text-2xl font-bold tabular-nums">{(perf?.bowlStrikeRate || 0).toFixed(2)}</div><div className="text-xs">Bowling S/R</div></div>
              <div className="flex items-center gap-2"><div className="text-2xl font-bold tabular-nums">{(perf?.economy || 0).toFixed(2)}</div><div className="text-xs">Economy</div></div>
              <div className="flex items-center gap-2"><div className="text-2xl font-bold tabular-nums">{(perf?.dotBallPercent || 0).toFixed(2)}%</div><div className="text-xs">Dot balls</div></div>
            </div>
          </div>
        </div>
      </div>

      {/* Player list */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12"><div className="spinner" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">Player</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">Team</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-dark-300 uppercase tracking-wider">Role</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-dark-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700">
                {displayed.map((p) => (
                  <tr key={p._id} className="hover:bg-dark-700/50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{p.name}</div>
                    </td>
                    <td className="px-4 py-3 text-dark-300">{p.team}</td>
                    <td className="px-4 py-3 text-dark-300">{p.role}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="btn-secondary inline-flex items-center" onClick={() => addToXI(p)}>
                        <Plus className="h-4 w-4 mr-1" /> Add
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
