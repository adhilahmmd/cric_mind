import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playersAPI } from '../utils/api';
import { Activity } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ScatterChart, Scatter, ZAxis, LabelList, ReferenceLine } from 'recharts';

const ROLE_TABS = [
  { key: 'Batsman', label: 'Batters' },
  { key: 'Wicketkeeper', label: 'Wicket Keepers' },
  { key: 'All-rounder', label: 'All-Rounders' },
  { key: 'Bowler', label: 'Bowlers' },
];

const PlayerAnalysis = () => {
  const [role, setRole] = useState('Batsman');
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedNames, setSelectedNames] = useState([]); // up to 2
  const [perfLoading, setPerfLoading] = useState(false);
  const [perfMap, setPerfMap] = useState({}); // name -> { name, team, innings, summary }
  const [teams, setTeams] = useState([]);
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [teamOpen, setTeamOpen] = useState(false);
  const teamDdRef = useRef(null);
  const [sortKey, setSortKey] = useState('name');
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'
  const cacheRef = useRef({});
  const hydratedRef = useRef(false);

  // Hydrate cache and UI state from sessionStorage once
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('playerAnalysisCache');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') cacheRef.current = parsed;
      }
      const sraw = sessionStorage.getItem('playerAnalysisState');
      if (sraw) {
        const st = JSON.parse(sraw);
        if (Array.isArray(st?.selectedTeams)) setSelectedTeams(st.selectedTeams);
        if (st?.role) setRole(st.role);
      }
      hydratedRef.current = true;
    } catch {}
  }, []);

  const persistCache = () => {
    try { sessionStorage.setItem('playerAnalysisCache', JSON.stringify(cacheRef.current)); } catch {}
  };

  // Persist UI state whenever role or selectedTeams change
  useEffect(() => {
    try { sessionStorage.setItem('playerAnalysisState', JSON.stringify({ role, selectedTeams })); } catch {}
  }, [role, selectedTeams]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const teamParam = selectedTeams.length ? selectedTeams.join(',') : undefined;
      const cacheKey = `${role}__${(selectedTeams.slice().sort().join(',') || 'ALL')}`;

      // Serve from cache if available
      const cached = cacheRef.current[cacheKey];
      if (cached && Array.isArray(cached.items)) {
        setPlayers(cached.items);
        setLoading(false);
        return;
      }
      if (role === 'Bowler') {
        const res = await playersAPI.getBowlingMetrics({ team: teamParam, limit: 500 });
        const list = res?.data?.data?.items || [];
        setPlayers(list);
        cacheRef.current[cacheKey] = { items: list, ts: Date.now() };
        persistCache();
      } else if (role === 'All-rounder') {
        // fetch batting list and bowling metrics, then merge by name+team
        const [batRes, bowlRes] = await Promise.all([
          playersAPI.getAll({ role, limit: 500, team: teamParam }),
          playersAPI.getBowlingMetrics({ team: teamParam, limit: 500 }),
        ]);
        const bats = batRes?.data?.data?.players || [];
        const bowls = bowlRes?.data?.data?.items || [];
        const bowlMap = new Map(bowls.map(b => [`${b.name}__${b.team}`, b]));
        const merged = bats.map(b => {
          const k = `${b.name}__${b.team}`;
          const w = bowlMap.get(k) || {};
          return { ...b, ...w };
        });
        setPlayers(merged);
        cacheRef.current[cacheKey] = { items: merged, ts: Date.now() };
        persistCache();
      } else {
        const res = await playersAPI.getAll({ role, limit: 500, team: teamParam });
        const list = res?.data?.data?.players || [];
        setPlayers(list);
        cacheRef.current[cacheKey] = { items: list, ts: Date.now() };
        persistCache();
      }
    } catch (e) {
      setError('Failed to load players');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hydratedRef.current) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, selectedTeams]);

  useEffect(() => {
    const loadTeams = async () => {
      try {
        const res = await playersAPI.getTeams();
        setTeams(res?.data?.data?.teams || []);
      } catch {}
    };
    loadTeams();
  }, []);

  // close dropdown on outside click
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

  const rows = useMemo(() => {
    if (role === 'Bowler') {
      return players.map(p => ({
        name: p.name,
        team: p.team,
        bowlingStyle: p.bowlingStyle || '-',
        innings: p.innings ?? 0,
        balls: p.balls ?? 0,
        runsConceded: p.runsConceded ?? 0,
        wickets: p.wickets ?? 0,
        economy: p.economy ?? 0,
        bowlAverage: p.bowlAverage ?? 0,
        bowlStrikeRate: p.bowlStrikeRate ?? 0,
        dotBallPercent: p.dotBallPercent ?? 0,
        maidens: p.maidens ?? 0,
      }));
    }
    if (role === 'All-rounder') {
      return players.map(p => ({
        name: p.name,
        team: p.team,
        battingStyle: p.battingStyle || '-',
        bowlingStyle: p.bowlingStyle || '-',
        innings: p.matches ?? 0, // batted
        runs: p.runs ?? 0,
        strikeRate: p.strikeRate ?? 0,
        average: p.average ?? 0,
        // bowling side
        inningsBowled: p.innings ?? p.bowlingInnings ?? 0,
        balls: p.balls ?? 0,
        wickets: p.wickets ?? 0,
        economy: p.economy ?? 0,
        bowlAverage: p.bowlAverage ?? 0,
        bowlStrikeRate: p.bowlStrikeRate ?? 0,
        maidens: p.maidens ?? 0,
      }));
    }
    return players.map(p => ({
      name: p.name,
      team: p.team,
      battingStyle: p.battingStyle || '-',
      innings: p.matches ?? 0,
      runs: p.runs ?? 0,
      balls: p.ballsFaced ?? 0, // might not exist; fallback 0
      strikeRate: p.strikeRate ?? 0,
      average: p.average ?? 0,
      position: p.battingPosition ?? '-',
      boundaryPercent: p.boundaryPercent ?? 0,
    }));
  }, [players, role]);

  // Role-aware sort options
  const roleSortOptions = useMemo(() => {
    const baseName = [{ label: 'Name', value: 'name' }];
    if (role === 'Batsman' || role === 'Wicketkeeper') {
      return [
        { label: 'Strike Rate', value: 'strikeRate' },
        { label: 'Batting Average', value: 'average' },
        { label: 'Boundary %', value: 'boundaryPercent' },
        ...baseName,
      ];
    }
    if (role === 'All-rounder') {
      return [
        { label: 'Batting Average', value: 'average' },
        { label: 'Strike Rate', value: 'strikeRate' },
        { label: 'Bowling Average', value: 'bowlAverage' },
        { label: 'Economy', value: 'economy' },
        ...baseName,
      ];
    }
    if (role === 'Bowler') {
      return [
        { label: 'Bowling Average', value: 'bowlAverage' },
        { label: 'Bowling Strike Rate', value: 'bowlStrikeRate' },
        { label: 'Economy', value: 'economy' },
        { label: 'Dot ball %', value: 'dotBallPercent' },
        ...baseName,
      ];
    }
    return [
      { label: 'Strike Rate', value: 'strikeRate' },
      { label: 'Batting Average', value: 'average' },
      { label: 'Boundary %', value: 'boundaryPercent' },
      { label: 'Economy', value: 'economy' },
      ...baseName,
    ];
  }, [role]);

  // Ensure sort key is valid when role changes
  useEffect(() => {
    if (!roleSortOptions.some(o => o.value === sortKey)) {
      setSortKey(roleSortOptions[0]?.value || 'name');
    }
  }, [role, roleSortOptions]);

  // Sorted rows for display
  const sortedRows = useMemo(() => {
    const arr = [...rows];
    const key = sortKey;
    const order = sortOrder === 'asc' ? 1 : -1;
    return arr.sort((a, b) => {
      const av = a?.[key];
      const bv = b?.[key];
      if (key === 'name') return order * String(av || '').localeCompare(String(bv || ''));
      const an = typeof av === 'number' ? av : Number(av) || 0;
      const bn = typeof bv === 'number' ? bv : Number(bv) || 0;
      if (an === bn) return String(a.name || '').localeCompare(String(b.name || ''));
      return order * (an - bn);
    });
  }, [rows, sortKey, sortOrder]);

  const chartData = useMemo(() => rows.map(r => ({
    name: r.name,
    average: Number(r.average) || 0,
    strikeRate: Number(r.strikeRate) || 0,
    boundaryPercent: Number(r.boundaryPercent) || 0,
  })), [rows]);

  const toggleSelected = (name) => {
    setSelectedNames(prev => {
      if (prev.includes(name)) {
        return prev.filter(n => n !== name);
      }
      if (prev.length >= 2) {
        // keep most recent two: drop first, add new
        return [prev[1], name];
      }
      return [...prev, name];
    });
  };

  const highlighted = (name) => selectedNames.length === 0 || selectedNames.includes(name);

  const filteredChartData = useMemo(() => {
    if (selectedNames.length === 0) return chartData;
    return chartData.filter(d => selectedNames.includes(d.name));
  }, [chartData, selectedNames]);

  // Load performance for up to two selected players
  useEffect(() => {
    const load = async () => {
      if (selectedNames.length === 0) {
        setPerfMap({});
        return;
      }
      try {
        setPerfLoading(true);
        const entries = await Promise.all(selectedNames.map(async (n) => {
          const row = rows.find(r => r.name === n);
          if (!row) return [n, null];
          const res = await playersAPI.getPerformance({ name: row.name, team: row.team, limit: 10 });
          return [n, res?.data?.data || null];
        }));
        const map = {};
        for (const [k, v] of entries) map[k] = v;
        setPerfMap(map);
      } catch (e) {
        setPerfMap({});
      } finally {
        setPerfLoading(false);
      }
    };
    load();
  }, [selectedNames, rows]);

  const CustomLineTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const p = payload[0]?.payload || {};
      const value = payload[0]?.value;
      const name = payload[0]?.name;
      return (
        <div style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8, padding: '6px 8px' }}>
          <div style={{ color: '#e5e7eb', fontSize: 12, marginBottom: 4 }}>
            {p.match || '-'}{p.matchDate ? ` — ${p.matchDate}` : ''}
          </div>

      {selectedNames.length > 0 && (
        <div className="flex items-center gap-3 mt-1">
          <div className="text-xs text-dark-300">Selected:</div>
          {selectedNames[0] && (
            <div className="inline-flex items-center gap-2 bg-dark-800 px-2 py-1 rounded-md border border-dark-700">
              <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-yellow-400 text-black">1</span>
              <span className="text-sm text-white">{selectedNames[0]}</span>
            </div>
          )}
          {selectedNames[1] && (
            <div className="inline-flex items-center gap-2 bg-dark-800 px-2 py-1 rounded-md border border-dark-700">
              <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-red-500 text-white">2</span>
              <span className="text-sm text-white">{selectedNames[1]}</span>
            </div>
          )}
        </div>
      )}
          <div style={{ color: '#facc15', fontSize: 12 }}>
            {name}: {value}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <h1 className="text-3xl font-bold text-white">Player Analysis</h1>
        </div>
        <button onClick={fetchData} className="btn-secondary">
          <Activity className="h-4 w-4 mr-2" /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto">
        <div className="inline-flex gap-2 bg-dark-800 rounded-lg p-1">
          {ROLE_TABS.map(t => (
            <button
              key={t.key}
              onClick={() => { setRole(t.key); setSelectedNames([]); }}
              className={`px-4 py-2 rounded-md whitespace-nowrap ${role === t.key ? 'bg-yellow-400 text-black' : 'text-white hover:bg-dark-700'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Section: Table Controls */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative" ref={teamDdRef}>
          <button
            type="button"
            onClick={() => setTeamOpen((v) => !v)}
            className="input !py-2 flex items-center gap-2 min-w-[240px] justify-between"
          >
            <span className="text-sm text-white">{selectedTeams.length ? `${selectedTeams.length} team(s) selected` : 'Select teams'}</span>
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
                        onChange={() => {
                          setSelectedTeams((prev) => checked ? prev.filter(x => x !== t) : [...prev, t]);
                        }}
                      />
                      <span className="text-sm text-white">{t}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-yellow-300 text-sm bg-yellow-500/10 border border-yellow-500/30 rounded-md px-3 py-2">
            Select a player by clicking the name to see their performance.
          </div>
          <select
            className="input"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value)}
          >
            {roleSortOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? 'Asc' : 'Desc'}
          </button>
        </div>
      </div>

      {/* Selected players + Clear */}
      {selectedNames.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="text-xs text-dark-300">Selected:</div>
            {selectedNames[0] && (
              <div className="inline-flex items-center gap-2 bg-dark-800 px-2 py-1 rounded-md border border-dark-700">
                <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-yellow-400 text-black">1</span>
                <span className="text-sm text-white">{selectedNames[0]}</span>
              </div>
            )}
            {selectedNames[1] && (
              <div className="inline-flex items-center gap-2 bg-dark-800 px-2 py-1 rounded-md border border-dark-700">
                <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-red-500 text-white">2</span>
                <span className="text-sm text-white">{selectedNames[1]}</span>
              </div>
            )}
          </div>
          <button className="btn-secondary" onClick={() => setSelectedNames([])}>Clear selected</button>
        </div>
      )}

      {/* Top Section: Player Stats Table */}
      <div className="card p-0 overflow-hidden">
        <div className="max-h-96 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-dark-800">
              {role === 'Bowler' ? (
                <tr className="text-dark-300">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Team</th>
                  <th className="px-4 py-3 text-left">Bowling Style</th>
                  <th className="px-4 py-3 text-right">Innings Bowled</th>
                  <th className="px-4 py-3 text-right">Balls Bowled</th>
                  <th className="px-4 py-3 text-right">Runs Conceded</th>
                  <th className="px-4 py-3 text-left">Wickets</th>
                  <th className="px-4 py-3 text-right">Economy</th>
                  <th className="px-4 py-3 text-right">Bowling Average</th>
                  <th className="px-4 py-3 text-right">Bowling Strike Rate</th>
                  <th className="px-4 py-3 text-right">Dot ball %</th>
                  <th className="px-4 py-3 text-right">Maidens</th>
                </tr>
              ) : role === 'All-rounder' ? (
                <tr className="text-dark-300">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Team</th>
                  <th className="px-4 py-3 text-left">Batting Style</th>
                  <th className="px-4 py-3 text-left">Bowling Style</th>
                  <th className="px-4 py-3 text-right">Innings Batted</th>
                  <th className="px-4 py-3 text-right">Runs</th>
                  <th className="px-4 py-3 text-right">Batting Avg</th>
                  <th className="px-4 py-3 text-left">Strike rate</th>
                  <th className="px-4 py-3 text-right">Innings Bowled</th>
                  <th className="px-4 py-3 text-right">Balls Bowled</th>
                  <th className="px-4 py-3 text-left">Wickets</th>
                  <th className="px-4 py-3 text-right">Economy</th>
                  <th className="px-4 py-3 text-right">Bowling Strike Rate</th>
                  <th className="px-4 py-3 text-right">Maidens</th>
                </tr>
              ) : (
                <tr className="text-dark-300">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Team</th>
                  <th className="px-4 py-3 text-left">Batting Style</th>
                  <th className="px-4 py-3 text-right">Innings Batted</th>
                  <th className="px-4 py-3 text-left">Runs</th>
                  <th className="px-4 py-3 text-right">Balls Faced</th>
                  <th className="px-4 py-3 text-right">Strike Rate</th>
                  <th className="px-4 py-3 text-right">Batting Average</th>
                  <th className="px-4 py-3 text-right">Batting Position</th>
                  <th className="px-4 py-3 text-right">Boundary %</th>
                </tr>
              )}
            </thead>
            <tbody>
              {sortedRows.map((r) => (
                role === 'Bowler' ? (
                  <tr key={r.name} className={`border-t border-dark-700 hover:bg-dark-800/50 ${selectedNames[0]===r.name ? 'ring-1 ring-yellow-400/40' : selectedNames[1]===r.name ? 'ring-1 ring-red-500/40' : ''} ${selectedNames.includes(r.name) ? 'bg-dark-800/40' : ''}`}>
                    <td className="px-4 py-2 text-primary-300 cursor-pointer" onClick={() => toggleSelected(r.name)}>
                      <div className="flex items-center gap-2">
                        {selectedNames[0] === r.name && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-yellow-400 text-black">1</span>
                        )}
                        {selectedNames[1] === r.name && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-red-500 text-white">2</span>
                        )}
                        <span className={`${selectedNames.includes(r.name) ? 'text-white font-medium' : 'text-primary-300'}`}>{r.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2">{r.team}</td>
                    <td className="px-4 py-2">{r.bowlingStyle || '-'}</td>
                    <td className="px-4 py-2 text-right">{r.innings}</td>
                    <td className="px-4 py-2 text-right">{r.balls}</td>
                    <td className="px-4 py-2 text-right">{r.runsConceded}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-40 h-3 bg-dark-700 rounded overflow-hidden">
                          <div
                            className={`h-full ${highlighted(r.name) ? 'bg-yellow-400' : 'bg-dark-500'}`}
                            style={{ width: `${Math.min(100, (r.wickets / Math.max(1, Math.max(...rows.map(x => x.wickets || 0))))) * 100}%` }}
                          />
                        </div>
                        <span className="tabular-nums">{r.wickets}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right">{(r.economy || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 text-right">{(r.bowlAverage || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 text-right">{(r.bowlStrikeRate || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 text-right">{(r.dotBallPercent || 0).toFixed(2)}%</td>
                    <td className="px-4 py-2 text-right">{r.maidens}</td>
                  </tr>
                ) : role === 'All-rounder' ? (
                  <tr key={r.name} className={`border-t border-dark-700 hover:bg-dark-800/50 ${selectedNames[0]===r.name ? 'ring-1 ring-yellow-400/40' : selectedNames[1]===r.name ? 'ring-1 ring-red-500/40' : ''} ${selectedNames.includes(r.name) ? 'bg-dark-800/40' : ''}`}>
                    <td className="px-4 py-2 text-primary-300 cursor-pointer" onClick={() => toggleSelected(r.name)}>
                      <div className="flex items-center gap-2">
                        {selectedNames[0] === r.name && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-yellow-400 text-black">1</span>
                        )}
                        {selectedNames[1] === r.name && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-red-500 text-white">2</span>
                        )}
                        <span className={`${selectedNames.includes(r.name) ? 'text-white font-medium' : 'text-primary-300'}`}>{r.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2">{r.team}</td>
                    <td className="px-4 py-2">{r.battingStyle || '-'}</td>
                    <td className="px-4 py-2">{r.bowlingStyle || '-'}</td>
                    <td className="px-4 py-2 text-right">{r.innings}</td>
                    <td className="px-4 py-2 text-right">{r.runs}</td>
                    <td className="px-4 py-2 text-right">{(r.average || 0).toFixed(2)}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-40 h-3 bg-dark-700 rounded overflow-hidden">
                          <div
                            className={`h-full ${highlighted(r.name) ? 'bg-orange-500' : 'bg-dark-500'}`}
                            style={{ width: `${Math.min(100, (r.strikeRate / Math.max(1, Math.max(...rows.map(x => x.strikeRate || 0))))) * 100}%` }}
                          />
                        </div>
                        <span className="tabular-nums">{(r.strikeRate || 0).toFixed(2)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right">{r.inningsBowled || 0}</td>
                    <td className="px-4 py-2 text-right">{r.balls}</td>
                    <td className="px-4 py-2 text-left">{r.wickets}</td>
                    <td className="px-4 py-2 text-right">{(r.economy || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 text-right">{(r.bowlStrikeRate || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 text-right">{r.maidens || 0}</td>
                  </tr>
                ) : (
                  <tr key={r.name} className={`border-t border-dark-700 hover:bg-dark-800/50 ${selectedNames[0]===r.name ? 'ring-1 ring-yellow-400/40' : selectedNames[1]===r.name ? 'ring-1 ring-red-500/40' : ''} ${selectedNames.includes(r.name) ? 'bg-dark-800/40' : ''}`}>
                    <td className="px-4 py-2 text-primary-300 cursor-pointer" onClick={() => toggleSelected(r.name)}>
                      <div className="flex items-center gap-2">
                        {selectedNames[0] === r.name && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-yellow-400 text-black">1</span>
                        )}
                        {selectedNames[1] === r.name && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-semibold rounded-full bg-red-500 text-white">2</span>
                        )}
                        <span className={`${selectedNames.includes(r.name) ? 'text-white font-medium' : 'text-primary-300'}`}>{r.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2">{r.team}</td>
                    <td className="px-4 py-2">{r.battingStyle}</td>
                    <td className="px-4 py-2 text-right">{r.innings}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-40 h-3 bg-dark-700 rounded overflow-hidden">
                          <div
                            className={`h-full ${highlighted(r.name) ? 'bg-yellow-400' : 'bg-dark-500'}`}
                            style={{ width: `${Math.min(100, (r.runs / Math.max(1, Math.max(...rows.map(x => x.runs))))) * 100}%` }}
                          />
                        </div>
                        <span className="tabular-nums">{r.runs}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right">{r.balls}</td>
                    <td className="px-4 py-2 text-right">{(r.strikeRate || 0).toFixed(1)}</td>
                    <td className="px-4 py-2 text-right">{(r.average || 0).toFixed(1)}</td>
                    <td className="px-4 py-2 text-right">{r.position}</td>
                    <td className="px-4 py-2 text-right">{(r.boundaryPercent || 0).toFixed(1)}%</td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Section — Analytics Charts */}
      {selectedNames.length > 0 ? (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            {selectedNames.length === 1 ? (
              <div className="text-sm text-dark-300">Performance — {perfMap[selectedNames[0]]?.name} ({perfMap[selectedNames[0]]?.team})</div>
            ) : (
              <div className="text-sm text-dark-300">Comparison — {selectedNames.join(' vs ')}</div>
            )}
            {perfLoading && <div className="text-xs text-dark-300">Loading…</div>}
          </div>
          {selectedNames.length === 1 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-dark-900 rounded-md p-3">
              <div className="text-xs text-dark-300 mb-1">{role === 'Bowler' ? 'Bowling Average' : 'Batting Avg'}</div>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={perfMap[selectedNames[0]]?.innings || []} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                  <XAxis dataKey="match" stroke="#9ca3af" fontSize={10} hide />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip content={<CustomLineTooltip />} />
                  <ReferenceLine y={role === 'Bowler' ? (perfMap[selectedNames[0]]?.summary?.bowlAverage || 0) : (perfMap[selectedNames[0]]?.summary?.average || 0)} stroke="#9ca3af" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey={role === 'Bowler' ? 'bowlAverage' : 'cumAverage'} stroke="#facc15" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-dark-900 rounded-md p-3">
              <div className="text-xs text-dark-300 mb-1">{role === 'All-rounder' || role === 'Bowler' ? 'Economy' : 'Avg Balls Faced'}</div>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={perfMap[selectedNames[0]]?.innings || []} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                  <XAxis dataKey="match" stroke="#9ca3af" fontSize={10} hide />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip content={<CustomLineTooltip />} />
                  {(role === 'All-rounder' || role === 'Bowler') && <ReferenceLine y={perfMap[selectedNames[0]]?.summary?.economy || 0} stroke="#9ca3af" strokeDasharray="4 4" />}
                  <Line type="monotone" dataKey={(role === 'All-rounder' || role === 'Bowler') ? 'economy' : 'ballsMA'} stroke="#facc15" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-dark-900 rounded-md p-3">
              <div className="text-xs text-dark-300 mb-1">{role === 'Bowler' ? 'Bowling Strike Rate' : 'Strike rate'}</div>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={perfMap[selectedNames[0]]?.innings || []} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                  <XAxis dataKey="match" stroke="#9ca3af" fontSize={10} hide />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip content={<CustomLineTooltip />} />
                  <ReferenceLine y={role === 'Bowler' ? (perfMap[selectedNames[0]]?.summary?.bowlStrikeRate || 0) : (perfMap[selectedNames[0]]?.summary?.strikeRate || 0)} stroke="#9ca3af" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey={role === 'Bowler' ? 'bowlStrikeRate' : 'sr'} stroke="#facc15" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-dark-900 rounded-md p-3">
              <div className="text-xs text-dark-300 mb-1">{role === 'All-rounder' ? 'Bowling Strike Rate' : role === 'Bowler' ? 'Dot ball %' : 'Boundary %'}</div>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={perfMap[selectedNames[0]]?.innings || []} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                  <XAxis dataKey="match" stroke="#9ca3af" fontSize={10} hide />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip content={<CustomLineTooltip />} />
                  {role === 'All-rounder' && <ReferenceLine y={perfMap[selectedNames[0]]?.summary?.bowlStrikeRate || 0} stroke="#9ca3af" strokeDasharray="4 4" />}
                  {role === 'Bowler' && <ReferenceLine y={perfMap[selectedNames[0]]?.summary?.dotBallPercent || 0} stroke="#9ca3af" strokeDasharray="4 4" />}
                  <Line type="monotone" dataKey={role === 'All-rounder' ? 'bowlStrikeRate' : role === 'Bowler' ? 'dotBallPercent' : 'boundaryPercent'} stroke="#facc15" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          ) : (
          // Two-player comparison overlay: yellow for first, red for second
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(() => {
              const p1 = perfMap[selectedNames[0]]?.innings || [];
              const p2 = perfMap[selectedNames[1]]?.innings || [];
              const maxLen = Math.max(p1.length, p2.length);
              const merge = (key1, key2) => Array.from({ length: maxLen }).map((_, i) => ({
                idx: i + 1,
                p1: p1[i]?.[key1] ?? null,
                p2: p2[i]?.[key2] ?? null,
                p1Match: p1[i]?.match || p1[i]?.match_id || null,
                p2Match: p2[i]?.match || p2[i]?.match_id || null,
                p1Date: p1[i]?.matchDate || null,
                p2Date: p2[i]?.matchDate || null,
              }));
              const charts = [
                { title: role === 'Bowler' ? 'Bowling Average' : 'Batting Avg', k1: role === 'Bowler' ? 'bowlAverage' : 'cumAverage', k2: role === 'Bowler' ? 'bowlAverage' : 'cumAverage' },
                { title: (role === 'All-rounder' || role === 'Bowler') ? 'Economy' : 'Avg Balls Faced', k1: (role === 'All-rounder' || role === 'Bowler') ? 'economy' : 'ballsMA', k2: (role === 'All-rounder' || role === 'Bowler') ? 'economy' : 'ballsMA' },
                { title: role === 'Bowler' ? 'Bowling Strike Rate' : 'Strike rate', k1: role === 'Bowler' ? 'bowlStrikeRate' : 'sr', k2: role === 'Bowler' ? 'bowlStrikeRate' : 'sr' },
                { title: role === 'All-rounder' ? 'Bowling Strike Rate' : role === 'Bowler' ? 'Dot ball %' : 'Boundary %', k1: role === 'All-rounder' ? 'bowlStrikeRate' : role === 'Bowler' ? 'dotBallPercent' : 'boundaryPercent', k2: role === 'All-rounder' ? 'bowlStrikeRate' : role === 'Bowler' ? 'dotBallPercent' : 'boundaryPercent' },
              ];
              return charts.map((c, idx) => (
                <div key={idx} className="bg-dark-900 rounded-md p-3">
                  <div className="text-xs text-dark-300 mb-1">{c.title}</div>
                  <ResponsiveContainer width="100%" height={140}>
                    <LineChart data={merge(c.k1, c.k2)} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
                      <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                      <XAxis dataKey="idx" stroke="#9ca3af" fontSize={10} />
                      <YAxis stroke="#9ca3af" fontSize={11} />
                      <Tooltip content={({ payload }) => {
                        const d = payload && payload[0] ? payload[0].payload : {};
                        return (
                          <div style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8, padding: '6px 8px' }}>
                            <div style={{ color: '#e5e7eb', fontSize: 12, marginBottom: 4 }}>
                              <div><span style={{ color: '#facc15' }}>{selectedNames[0]}:</span> {d.p1Match || '-'}{d.p1Date ? ` — ${d.p1Date}` : ''}</div>
                              <div><span style={{ color: '#ef4444' }}>{selectedNames[1]}:</span> {d.p2Match || '-'}{d.p2Date ? ` — ${d.p2Date}` : ''}</div>
                            </div>
                          </div>
                        );
                      }} />
                      <Line type="monotone" dataKey="p1" name={selectedNames[0]} stroke="#facc15" strokeWidth={2} dot={{ r: 2, fill: '#ffffff' }} connectNulls />
                      <Line type="monotone" dataKey="p2" name={selectedNames[1]} stroke="#ef4444" strokeWidth={2} dot={{ r: 2, fill: '#ffffff' }} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ));
            })()}
          </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <div className="card p-4">
              <div className="text-sm text-dark-300 mb-2">Batting Avg vs Player</div>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={filteredChartData} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} hide />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="average" stroke="#facc15" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="card p-4">
              <div className="text-sm text-dark-300 mb-2">Strike Rate vs Player</div>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={filteredChartData} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} hide />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="strikeRate" stroke="#facc15" strokeWidth={2} dot={{ r: 3, fill: '#ffffff' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-4">
            <div className="text-sm text-dark-300 mb-2">Avg vs SR vs Boundary %</div>
            <ResponsiveContainer width="100%" height={340}>
              <ScatterChart>
                <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                <XAxis type="number" dataKey="average" name="Average" stroke="#9ca3af" />
                <YAxis type="number" dataKey="strikeRate" name="Strike Rate" stroke="#9ca3af" />
                <ZAxis type="number" dataKey="boundaryPercent" range={[60, 400]} name="Boundary %" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                <Scatter data={filteredChartData} fill="#facc15">
                  <LabelList dataKey="name" position="top" style={{ fill: '#e5e7eb', fontSize: 10 }} />
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayerAnalysis;
