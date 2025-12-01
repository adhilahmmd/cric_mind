import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Home, 
  BarChart3, 
  Users, 
  Shield, 
  Brain, 
  Upload,
  Settings,
  Trophy
} from 'lucide-react';

const Sidebar = () => {
  const { user, isAdmin } = useAuth();

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/dashboard', icon: BarChart3, label: 'Player Analysis' },
    { to: '/players', icon: Users, label: 'Players' },
    { to: '/teams', icon: Shield, label: 'Teams' },
    { to: '/ai', icon: Brain, label: 'AI XI' },
    { to: '/best-xi', icon: Users, label: 'Best XI' },
  ];

  const adminItems = [
    { to: '/admin', icon: Settings, label: 'Admin Panel' },
  ];

  return (
    <div className="bg-dark-800 w-64 min-h-screen border-r border-dark-700">
      <div className="p-6">
        <div className="flex items-center space-x-2">
          <Trophy className="h-8 w-8 text-primary-500" />
          <h1 className="text-xl font-bold text-gradient">CricMind</h1>
        </div>
        <p className="text-sm text-dark-400 mt-1">AI Cricket Analysis</p>
      </div>

      <nav className="mt-8 px-4">
        <div className="space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-item ${isActive ? 'active' : ''}`
              }
            >
              <item.icon className="h-5 w-5 mr-3" />
              {item.label}
            </NavLink>
          ))}
        </div>

        {isAdmin() && (
          <div className="mt-8">
            <div className="px-4 py-2 text-xs font-semibold text-dark-400 uppercase tracking-wide">
              Admin
            </div>
            <div className="space-y-2">
              {adminItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `sidebar-item ${isActive ? 'active' : ''}`
                  }
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </nav>

      {user && (
        <div className="absolute bottom-0 w-64 p-4 border-t border-dark-700">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {user.username?.[0]?.toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-dark-100 truncate">
                {user.username}
              </p>
              <p className="text-xs text-dark-400 capitalize">
                {user.role}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
