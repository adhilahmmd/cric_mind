import React, { useState, useEffect, useRef } from 'react';
import { aiAPI, playersAPI } from '../utils/api';
import { Brain, Users, Trophy, Target, Zap, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const AIRecommendations = () => {
  const [bestXI, setBestXI] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    team: [],
    matchType: 'all'
  });
  const [teams, setTeams] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [teamOpen, setTeamOpen] = useState(false);
  const teamDdRef = useRef(null);
  const cacheRef = useRef({});
  const hydratedRef = useRef(false);

  useEffect(() => {
    loadTeams();
    try {
      const raw = sessionStorage.getItem('aiBestXICache');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') cacheRef.current = parsed;
      }
      const sraw = sessionStorage.getItem('aiBestXIState');
      if (sraw) {
        const st = JSON.parse(sraw);
        if (Array.isArray(st?.team)) setFilters(prev => ({ ...prev, team: st.team }));
        if (st?.matchType) setFilters(prev => ({ ...prev, matchType: st.matchType }));
      }
      hydratedRef.current = true;
    } catch {}
    loadRecommendations();
  }, []);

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

  // Auto-generate Best XI after hydration so returning to tab restores data
  useEffect(() => {
    if (!hydratedRef.current) return;
    generateBestXI();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.team, filters.matchType]);

  const CACHE_VER = 'v2-team-stats';
  const persistCache = () => { try { sessionStorage.setItem('aiBestXICache', JSON.stringify(cacheRef.current)); } catch {} };

  const generateBestXI = async () => {
    setLoading(true);
    try {
      const params = { ...filters, team: filters.team.length ? filters.team.join(',') : '' };
      const key = `${CACHE_VER}__${params.matchType || 'all'}__${(filters.team.slice().sort().join(',') || 'ALL')}`;
      const cached = cacheRef.current[key];
      if (cached) {
        setBestXI(cached);
        setLoading(false);
        return;
      }
      const response = await aiAPI.getBestXI(params);
      if (response.data.success) {
        setBestXI(response.data.data);
        cacheRef.current[key] = response.data.data;
        persistCache();
        toast.success('Best XI generated successfully!');
      }
    } catch (error) {
      console.error('Failed to generate Best XI:', error);
      toast.error('Failed to generate Best XI');
    } finally {
      setLoading(false);
    }
  };

  const loadRecommendations = async () => {
    try {
      const response = await aiAPI.getRecommendations({ limit: 5 });
      if (response.data.success) {
        setRecommendations(response.data.data.recommendations);
      }
    } catch (error) {
      console.error('Failed to load recommendations:', error);
    }
  };

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    try { sessionStorage.setItem('aiBestXIState', JSON.stringify(next)); } catch {}
  };

  // Outside click to close team dropdown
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

  const toggleTeam = (t) => {
    const exists = filters.team.includes(t);
    if (exists) {
      setFilters(prev => ({ ...prev, team: prev.team.filter(x => x !== t) }));
      return;
    }
    if (filters.team.length >= 2) {
      toast.error('Select at most 2 teams');
      return;
    }
    setFilters(prev => ({ ...prev, team: [...prev.team, t] }));
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'Batsman': return 'bg-green-500/20 text-green-400';
      case 'Bowler': return 'bg-red-500/20 text-red-400';
      case 'All-rounder': return 'bg-blue-500/20 text-blue-400';
      case 'Wicketkeeper': return 'bg-yellow-500/20 text-yellow-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <Brain className="h-12 w-12 text-primary-500" />
        </div>
        <h1 className="text-3xl font-bold text-white">AI Cricket Recommendations</h1>
        <p className="text-dark-400 max-w-2xl mx-auto">
          Get AI-powered insights for optimal team selection and player recommendations 
          based on comprehensive statistical analysis.
        </p>
      </div>

      {/* Filters */}
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative" ref={teamDdRef}>
            <label className="block text-sm font-medium text-dark-200 mb-2">
              Team Filter (max 2)
            </label>
            <button
              type="button"
              onClick={() => setTeamOpen(v => !v)}
              className="input !py-2 flex items-center justify-between w-full"
            >
              <span className="text-sm text-white">{filters.team.length ? `${filters.team.length} team(s) selected` : 'Select teams'}</span>
              <span className="text-dark-300">▾</span>
            </button>
            {teamOpen && (
              <div className="absolute z-20 mt-2 w-full max-h-64 overflow-auto bg-dark-800 border border-dark-700 rounded-md shadow-lg p-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-dark-300">Choose up to 2 teams</div>
                  {filters.team.length > 0 && (
                    <button className="text-xs text-yellow-300 hover:text-yellow-200" onClick={() => setFilters(prev => ({ ...prev, team: [] }))}>Clear</button>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  {teams.map((t) => {
                    const checked = filters.team.includes(t);
                    return (
                      <label key={t} className="inline-flex items-center gap-2 px-2 py-1 rounded hover:bg-dark-700 cursor-pointer">
                        <input
                          type="checkbox"
                          className="accent-yellow-400"
                          checked={checked}
                          onChange={() => toggleTeam(t)}
                        />
                        <span className="text-sm text-white">{t}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-200 mb-2">
              Match Type
            </label>
            <select
              className="input"
              value={filters.matchType}
              onChange={(e) => handleFilterChange('matchType', e.target.value)}
            >
              <option value="all">All Formats</option>
              <option value="t20">T20</option>
              <option value="odi">ODI</option>
              <option value="test">Test</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={generateBestXI}
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center"
            >
              {loading ? (
                <>
                  <div className="spinner mr-2"></div>
                  Generating...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Generate Best XI
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Best XI Display */}
      {bestXI && (
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center">
                <Trophy className="h-6 w-6 text-yellow-500 mr-2" />
                Recommended Best XI
              </h2>
              <div className="text-sm text-dark-400">
                Algorithm: {bestXI.algorithm}
              </div>
            </div>

            {/* Team Composition Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-green-500/10 rounded-lg">
                <div className="text-lg font-bold text-green-400">
                  {bestXI.teamComposition.batsmen}
                </div>
                <div className="text-xs text-green-300">Batsmen</div>
              </div>
              <div className="text-center p-3 bg-blue-500/10 rounded-lg">
                <div className="text-lg font-bold text-blue-400">
                  {bestXI.teamComposition.allRounders}
                </div>
                <div className="text-xs text-blue-300">All-rounders</div>
              </div>
              <div className="text-center p-3 bg-red-500/10 rounded-lg">
                <div className="text-lg font-bold text-red-400">
                  {bestXI.teamComposition.bowlers}
                </div>
                <div className="text-xs text-red-300">Bowlers</div>
              </div>
              <div className="text-center p-3 bg-yellow-500/10 rounded-lg">
                <div className="text-lg font-bold text-yellow-400">
                  {bestXI.teamComposition.wicketkeeper}
                </div>
                <div className="text-xs text-yellow-300">Wicketkeeper</div>
              </div>
            </div>

            {/* Players List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bestXI.bestXI.map((player, index) => (
                <div key={player._id} className="card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-sm font-bold text-white mr-3">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-white">{player.name}</div>
                        <div className="text-xs text-dark-400">{player.team}</div>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(player.role)}`}>
                      {player.role}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center">
                      <Target className="h-3 w-3 text-green-400 mr-1" />
                      <span className="text-dark-300">{player.runs || 0} runs</span>
                    </div>
                    <div className="flex items-center">
                      <Trophy className="h-3 w-3 text-yellow-400 mr-1" />
                      <span className="text-dark-300">{player.wickets || 0} wickets</span>
                    </div>
                    <div className="text-dark-300">
                      Avg: {player.average?.toFixed(1) || 0}
                    </div>
                    <div className="text-dark-300">
                      SR: {player.strikeRate?.toFixed(1) || 0}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Team Performance Bar */}
            <div className="mt-6 pt-6 border-t border-dark-700">
              <div className="rounded-lg bg-yellow-500/80 text-black px-4 py-3">
                <div className="flex items-center gap-6 flex-wrap">
                  <div className="font-semibold whitespace-nowrap mr-2">Team Performance</div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold tabular-nums">{(bestXI.teamStats.battingAverage || 0).toFixed(2)}</div>
                    <div className="text-xs">Batting Avg</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold tabular-nums">{(bestXI.teamStats.strikeRate || 0).toFixed(2)}</div>
                    <div className="text-xs">Strike rate</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold tabular-nums">{(bestXI.teamStats.avgBallsFaced || 0).toFixed(2)}</div>
                    <div className="text-xs">Average Balls Faced</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold tabular-nums">{(bestXI.teamStats.bowlAverage || 0).toFixed(2)}</div>
                    <div className="text-xs">Bowling Avg</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold tabular-nums">{(bestXI.teamStats.bowlStrikeRate || 0).toFixed(2)}</div>
                    <div className="text-xs">Bowling S/R</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold tabular-nums">{(bestXI.teamStats.economy || 0).toFixed(2)}</div>
                    <div className="text-xs">Economy</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold tabular-nums">{(bestXI.teamStats.dotBallPercent || 0).toFixed(2)}%</div>
                    <div className="text-xs">Dot balls</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Player Recommendations */}
      {recommendations.length > 0 && (
        <div className="card p-6">
          <h3 className="text-xl font-semibold text-white mb-6 flex items-center">
            <Zap className="h-5 w-5 text-primary-500 mr-2" />
            Top Player Recommendations
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendations.map((player, index) => (
              <div key={player._id} className="card p-4 hover:bg-dark-700 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-white">
                        {player.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="ml-3">
                      <div className="font-medium text-white">{player.name}</div>
                      <div className="text-sm text-dark-400">{player.team}</div>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(player.role)}`}>
                    {player.role}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-dark-400">Runs:</span>
                    <span className="text-white">{player.runs || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">Wickets:</span>
                    <span className="text-white">{player.wickets || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">Average:</span>
                    <span className="text-white">{player.average?.toFixed(1) || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Insights */}
      <div className="card p-6 bg-gradient-to-r from-primary-900/20 to-primary-800/20 border-primary-700">
        <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
          <Brain className="h-5 w-5 text-primary-400 mr-2" />
          AI Insights
        </h3>
        <div className="space-y-3 text-dark-300">
          <p>• The AI recommendation system analyzes player statistics including runs, wickets, averages, and strike rates.</p>
          <p>• Team balance is optimized by selecting players across different roles: batsmen, bowlers, all-rounders, and wicketkeepers.</p>
          <p>• Recent form and performance trends are considered in the selection algorithm.</p>
          <p>• The system ensures a balanced team composition suitable for different match formats.</p>
        </div>
      </div>
    </div>
  );
};

export default AIRecommendations;
