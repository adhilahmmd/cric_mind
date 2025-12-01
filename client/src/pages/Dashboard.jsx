import React, { useState, useEffect } from 'react';
import { playersAPI } from '../utils/api';
import { 
  Users, 
  Trophy, 
  Target, 
  TrendingUp,
  BarChart3,
  PieChart,
  Activity
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await playersAPI.getStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400">{error}</p>
        <button onClick={fetchStats} className="btn-primary mt-4">
          Retry
        </button>
      </div>
    );
  }

  const kpiCards = [
    {
      title: 'Total Players',
      value: stats?.overview?.totalPlayers || 0,
      icon: Users,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10'
    },
    {
      title: 'Total Runs',
      value: stats?.overview?.totalRuns?.toLocaleString() || 0,
      icon: Target,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10'
    },
    {
      title: 'Total Wickets',
      value: stats?.overview?.totalWickets || 0,
      icon: Trophy,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10'
    },
    {
      title: 'Avg Strike Rate',
      value: stats?.overview?.avgStrikeRate?.toFixed(1) || 0,
      icon: TrendingUp,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10'
    }
  ];

  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  const topBatsmenData = stats?.topBatsmen?.map(player => ({
    name: player.name.length > 10 ? player.name.substring(0, 10) + '...' : player.name,
    runs: player.runs,
    average: player.average,
    strikeRate: player.strikeRate
  })) || [];

  const topBowlersData = stats?.topBowlers?.map(player => ({
    name: player.name.length > 10 ? player.name.substring(0, 10) + '...' : player.name,
    wickets: player.wickets,
    economy: player.economy
  })) || [];

  const teamData = stats?.teamStats?.map(team => ({
    name: team._id,
    players: team.playerCount,
    runs: team.totalRuns,
    wickets: team.totalWickets
  })) || [];

  const roleData = stats?.roleStats?.map(role => ({
    name: role._id,
    value: role.count
  })) || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Cricket Analytics Dashboard</h1>
          <p className="text-dark-400 mt-2">Comprehensive cricket statistics and insights</p>
        </div>
        <button onClick={fetchStats} className="btn-secondary">
          <Activity className="h-4 w-4 mr-2" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((kpi, index) => (
          <div key={index} className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-dark-400 text-sm font-medium">{kpi.title}</p>
                <p className="text-2xl font-bold text-white mt-2">{kpi.value}</p>
              </div>
              <div className={`p-3 rounded-lg ${kpi.bgColor}`}>
                <kpi.icon className={`h-6 w-6 ${kpi.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Batsmen Chart */}
        <div className="card p-6">
          <div className="flex items-center mb-6">
            <BarChart3 className="h-5 w-5 text-primary-500 mr-2" />
            <h3 className="text-lg font-semibold text-white">Top Batsmen</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topBatsmenData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="name" 
                stroke="#9ca3af"
                fontSize={12}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="runs" fill="#0ea5e9" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Role Distribution */}
        <div className="card p-6">
          <div className="flex items-center mb-6">
            <PieChart className="h-5 w-5 text-primary-500 mr-2" />
            <h3 className="text-lg font-semibold text-white">Player Roles</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={roleData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {roleData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>

        {/* Top Bowlers Chart */}
        <div className="card p-6">
          <div className="flex items-center mb-6">
            <BarChart3 className="h-5 w-5 text-primary-500 mr-2" />
            <h3 className="text-lg font-semibold text-white">Top Bowlers</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topBowlersData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="name" 
                stroke="#9ca3af"
                fontSize={12}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="wickets" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Team Performance */}
        <div className="card p-6">
          <div className="flex items-center mb-6">
            <BarChart3 className="h-5 w-5 text-primary-500 mr-2" />
            <h3 className="text-lg font-semibold text-white">Team Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={teamData.slice(0, 8)}>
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
              />
              <Bar dataKey="players" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Quick Stats</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary-400">
              {stats?.overview?.avgBattingAverage?.toFixed(1) || 0}
            </div>
            <div className="text-sm text-dark-400">Average Batting Avg</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">
              {stats?.topBatsmen?.[0]?.runs || 0}
            </div>
            <div className="text-sm text-dark-400">Highest Runs</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-400">
              {stats?.topBowlers?.[0]?.wickets || 0}
            </div>
            <div className="text-sm text-dark-400">Most Wickets</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
