import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart3, 
  Users, 
  Trophy, 
  Brain, 
  ArrowRight,
  Shield,
  TrendingUp
} from 'lucide-react';

const Home = () => {
  const { isAuthenticated, user } = useAuth();

  const features = [
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Comprehensive cricket statistics and performance metrics',
      link: '/dashboard'
    },
    {
      icon: Users,
      title: 'Player Database',
      description: 'Detailed player profiles with career statistics',
      link: '/players'
    },
    {
      icon: Shield,
      title: 'Team Analysis',
      description: 'Team-wise performance comparison and insights',
      link: '/teams'
    },
    {
      icon: Brain,
      title: 'AI Recommendations',
      description: 'ML-powered best XI selection and player suggestions',
      link: '/ai'
    }
  ];

  const stats = [
    { label: 'Players Analyzed', value: '500+', icon: Users },
    { label: 'Matches Covered', value: '200+', icon: Trophy },
    { label: 'Teams Tracked', value: '20+', icon: Shield },
    { label: 'AI Predictions', value: '1000+', icon: Brain }
  ];

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <Trophy className="h-16 w-16 text-primary-500" />
        </div>
        <h1 className="text-4xl font-bold text-white">
          Welcome to <span className="text-gradient">CricMind</span>
        </h1>
        <p className="text-xl text-dark-300 max-w-2xl mx-auto">
          AI-powered cricket analysis dashboard for comprehensive player statistics, 
          team insights, and intelligent recommendations.
        </p>
        
        {!isAuthenticated() ? (
          <div className="flex justify-center space-x-4">
            <Link to="/register" className="btn-primary">
              Get Started
            </Link>
            <Link to="/login" className="btn-secondary">
              Sign In
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-dark-400">
              Welcome back, <span className="text-primary-400 font-medium">{user?.username}</span>!
            </p>
            <Link to="/dashboard" className="btn-primary inline-flex items-center">
              Go to Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="card p-6 text-center">
            <stat.icon className="h-8 w-8 text-primary-500 mx-auto mb-3" />
            <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
            <div className="text-sm text-dark-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Features Section */}
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Powerful Features</h2>
          <p className="text-dark-300 max-w-2xl mx-auto">
            Discover comprehensive cricket analytics tools designed for players, coaches, and cricket enthusiasts.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {features.map((feature, index) => (
            <Link
              key={index}
              to={feature.link}
              className="card p-6 hover:bg-dark-700 transition-colors group"
            >
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-primary-600 rounded-lg group-hover:bg-primary-500 transition-colors">
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-dark-300 mb-3">{feature.description}</p>
                  <div className="flex items-center text-primary-400 text-sm font-medium">
                    Explore
                    <ArrowRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* CTA Section */}
      <div className="card p-8 text-center bg-gradient-to-r from-primary-900/20 to-primary-800/20 border-primary-700">
        <TrendingUp className="h-12 w-12 text-primary-400 mx-auto mb-4" />
        <h3 className="text-2xl font-bold text-white mb-4">
          Ready to Analyze Cricket Data?
        </h3>
        <p className="text-dark-300 mb-6 max-w-md mx-auto">
          Join thousands of cricket enthusiasts using CricMind for data-driven insights.
        </p>
        {!isAuthenticated() ? (
          <Link to="/register" className="btn-primary">
            Start Your Journey
          </Link>
        ) : (
          <Link to="/dashboard" className="btn-primary">
            View Dashboard
          </Link>
        )}
      </div>
    </div>
  );
};

export default Home;
