import React, { useState, useEffect } from 'react';
import { playersAPI } from '../utils/api';
import { Shield, Users, Trophy, Target, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Teams = () => {
  const [teams, setTeams] = useState([]);
  const [teamStats, setTeamStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState(null);

  useEffect(() => {
    loadTeamData();
  }, []);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      const [teamsResponse, statsResponse] = await Promise.all([
        playersAPI.getTeams(),
        playersAPI.getStats()
      ]);

      if (teamsResponse.data.success) {
        setTeams(teamsResponse.data.data.teams);
      }

      if (statsResponse.data.success) {
        setTeamStats(statsResponse.data.data.teamStats || []);
      }
    } catch (error) {
      console.error('Failed to load team data:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartData = teamStats.map(team => ({
    name: team._id.length > 8 ? team._id.substring(0, 8) + '...' : team._id,
    fullName: team._id,
    players: team.playerCount,
    runs: team.totalRuns,
    wickets: team.totalWickets
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Team Analysis</h1>
        <p className="text-dark-400 mt-2">Compare team performance and player distribution</p>
      </div>

      {/* Team Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 text-center">
          <Shield className="h-8 w-8 text-primary-500 mx-auto mb-3" />
          <div className="text-2xl font-bold text-white mb-1">{teams.length}</div>
          <div className="text-sm text-dark-400">Total Teams</div>
        </div>
        
        <div className="card p-6 text-center">
          <Users className="h-8 w-8 text-green-500 mx-auto mb-3" />
          <div className="text-2xl font-bold text-white mb-1">
            {teamStats.reduce((sum, team) => sum + team.playerCount, 0)}
          </div>
          <div className="text-sm text-dark-400">Total Players</div>
        </div>
        
        <div className="card p-6 text-center">
          <Trophy className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
          <div className="text-2xl font-bold text-white mb-1">
            {Math.round(teamStats.reduce((sum, team) => sum + team.playerCount, 0) / teams.length) || 0}
          </div>
          <div className="text-sm text-dark-400">Avg Players/Team</div>
        </div>
      </div>

      {/* Team Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Player Distribution */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-6 flex items-center">
            <Users className="h-5 w-5 text-primary-500 mr-2" />
            Player Distribution by Team
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="name" 
                stroke="#9ca3af"
                fontSize={12}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
                formatter={(value, name, props) => [
                  value,
                  name === 'players' ? 'Players' : name,
                  props.payload.fullName
                ]}
              />
              <Bar dataKey="players" fill="#0ea5e9" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Team Runs */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-6 flex items-center">
            <Target className="h-5 w-5 text-green-500 mr-2" />
            Total Runs by Team
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="name" 
                stroke="#9ca3af"
                fontSize={12}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
                formatter={(value, name, props) => [
                  value.toLocaleString(),
                  'Total Runs',
                  props.payload.fullName
                ]}
              />
              <Bar dataKey="runs" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Team Cards */}
      <div>
        <h3 className="text-xl font-semibold text-white mb-6">Team Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teamStats.map((team, index) => (
            <div 
              key={team._id} 
              className="card p-6 hover:bg-dark-700 transition-colors cursor-pointer"
              onClick={() => setSelectedTeam(team)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-primary-600 rounded-lg flex items-center justify-center">
                    <Shield className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-3">
                    <h4 className="font-semibold text-white">{team._id}</h4>
                    <p className="text-sm text-dark-400">{team.playerCount} players</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Target className="h-4 w-4 text-green-400 mr-2" />
                    <span className="text-sm text-dark-300">Total Runs</span>
                  </div>
                  <span className="text-sm font-medium text-white">
                    {team.totalRuns.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Trophy className="h-4 w-4 text-yellow-400 mr-2" />
                    <span className="text-sm text-dark-300">Total Wickets</span>
                  </div>
                  <span className="text-sm font-medium text-white">
                    {team.totalWickets}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <TrendingUp className="h-4 w-4 text-primary-400 mr-2" />
                    <span className="text-sm text-dark-300">Avg Runs/Player</span>
                  </div>
                  <span className="text-sm font-medium text-white">
                    {Math.round(team.totalRuns / team.playerCount)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Team Detail Modal */}
      {selectedTeam && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-dark-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white">{selectedTeam._id}</h3>
                <button
                  onClick={() => setSelectedTeam(null)}
                  className="text-dark-400 hover:text-white"
                >
                  ×
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-dark-700 rounded-lg">
                    <Users className="h-6 w-6 text-primary-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-white">{selectedTeam.playerCount}</div>
                    <div className="text-xs text-dark-400">Players</div>
                  </div>
                  
                  <div className="text-center p-4 bg-dark-700 rounded-lg">
                    <Target className="h-6 w-6 text-green-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-white">
                      {selectedTeam.totalRuns.toLocaleString()}
                    </div>
                    <div className="text-xs text-dark-400">Total Runs</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-dark-700 rounded-lg">
                    <Trophy className="h-6 w-6 text-yellow-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-white">{selectedTeam.totalWickets}</div>
                    <div className="text-xs text-dark-400">Total Wickets</div>
                  </div>
                  
                  <div className="text-center p-4 bg-dark-700 rounded-lg">
                    <TrendingUp className="h-6 w-6 text-purple-500 mx-auto mb-2" />
                    <div className="text-lg font-bold text-white">
                      {Math.round(selectedTeam.totalRuns / selectedTeam.playerCount)}
                    </div>
                    <div className="text-xs text-dark-400">Avg Runs/Player</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Teams;
