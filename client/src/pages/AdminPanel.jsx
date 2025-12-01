import React, { useState, useEffect } from 'react';
import { uploadAPI, playersAPI } from '../utils/api';
import { 
  Upload, 
  FileText, 
  Users, 
  Database, 
  Activity,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminPanel = () => {
  const [uploadHistory, setUploadHistory] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadUploadHistory();
    loadStats();
  }, []);

  const loadUploadHistory = async () => {
    try {
      const response = await uploadAPI.getHistory();
      if (response.data.success) {
        setUploadHistory(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load upload history:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await playersAPI.getStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        toast.error('Please select a CSV file');
        return;
      }
      setSelectedFile(file);
      setUploadResult(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('csvFile', selectedFile);

    try {
      const response = await uploadAPI.uploadCSV(formData);
      if (response.data.success) {
        setUploadResult(response.data.data);
        toast.success('CSV uploaded successfully!');
        loadUploadHistory();
        loadStats();
        setSelectedFile(null);
        // Reset file input
        const fileInput = document.getElementById('csvFile');
        if (fileInput) fileInput.value = '';
      }
    } catch (error) {
      console.error('Upload failed:', error);
      const message = error.response?.data?.message || 'Upload failed';
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const adminStats = [
    {
      title: 'Total Players',
      value: stats?.overview?.totalPlayers || 0,
      icon: Users,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10'
    },
    {
      title: 'Last Updated',
      value: uploadHistory?.lastUpdated 
        ? new Date(uploadHistory.lastUpdated).toLocaleDateString()
        : 'Never',
      icon: Clock,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10'
    },
    {
      title: 'Database Size',
      value: `${uploadHistory?.totalPlayers || 0} records`,
      icon: Database,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10'
    },
    {
      title: 'System Status',
      value: 'Active',
      icon: Activity,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
        <p className="text-dark-400 mt-2">Manage cricket data and system settings</p>
      </div>

      {/* Admin Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {adminStats.map((stat, index) => (
          <div key={index} className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-dark-400 text-sm font-medium">{stat.title}</p>
                <p className="text-xl font-bold text-white mt-2">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CSV Upload Section */}
      <div className="card p-6">
        <div className="flex items-center mb-6">
          <Upload className="h-6 w-6 text-primary-500 mr-3" />
          <h2 className="text-xl font-semibold text-white">Upload Player Data</h2>
        </div>

        <div className="space-y-6">
          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-dark-200 mb-2">
              Select CSV File
            </label>
            <div className="flex items-center space-x-4">
              <input
                id="csvFile"
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="input file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-600 file:text-white hover:file:bg-primary-700"
              />
              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? (
                  <>
                    <div className="spinner mr-2"></div>
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload CSV
                  </>
                )}
              </button>
            </div>
            {selectedFile && (
              <p className="text-sm text-dark-400 mt-2">
                Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>

          {/* CSV Format Guide */}
          <div className="bg-dark-700 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-white mb-2">CSV Format Requirements:</h3>
            <div className="text-sm text-dark-300 space-y-1">
              <p>• Required columns: name, team, role</p>
              <p>• Optional columns: runs, wickets, average, strikeRate, economy, matches</p>
              <p>• Role values: Batsman, Bowler, All-rounder, Wicketkeeper</p>
              <p>• Maximum file size: 5MB</p>
            </div>
          </div>

          {/* Upload Result */}
          {uploadResult && (
            <div className="bg-dark-700 p-4 rounded-lg">
              <div className="flex items-center mb-3">
                <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
                <h3 className="text-sm font-medium text-white">Upload Results</h3>
              </div>
              
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-green-400">{uploadResult.created}</div>
                  <div className="text-xs text-dark-400">Created</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-400">{uploadResult.updated}</div>
                  <div className="text-xs text-dark-400">Updated</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-yellow-400">{uploadResult.totalProcessed}</div>
                  <div className="text-xs text-dark-400">Total Processed</div>
                </div>
              </div>

              {uploadResult.errors && uploadResult.errors.length > 0 && (
                <div>
                  <div className="flex items-center mb-2">
                    <AlertCircle className="h-4 w-4 text-red-400 mr-2" />
                    <span className="text-sm font-medium text-red-400">Errors:</span>
                  </div>
                  <div className="max-h-32 overflow-y-auto">
                    {uploadResult.errors.map((error, index) => (
                      <p key={index} className="text-xs text-red-300 mb-1">• {error}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Data Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions */}
        <div className="card p-6">
          <div className="flex items-center mb-6">
            <FileText className="h-6 w-6 text-primary-500 mr-3" />
            <h2 className="text-xl font-semibold text-white">Quick Actions</h2>
          </div>

          <div className="space-y-4">
            <button className="w-full btn-secondary text-left">
              <Users className="h-4 w-4 mr-2" />
              Manage Players
            </button>
            <button className="w-full btn-secondary text-left">
              <Database className="h-4 w-4 mr-2" />
              Export Data
            </button>
            <button className="w-full btn-secondary text-left">
              <Activity className="h-4 w-4 mr-2" />
              View System Logs
            </button>
          </div>
        </div>

        {/* System Information */}
        <div className="card p-6">
          <div className="flex items-center mb-6">
            <Activity className="h-6 w-6 text-primary-500 mr-3" />
            <h2 className="text-xl font-semibold text-white">System Information</h2>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between">
              <span className="text-dark-400">Application Version:</span>
              <span className="text-white">v1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Database Status:</span>
              <span className="text-green-400">Connected</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Last Backup:</span>
              <span className="text-white">
                {uploadHistory?.lastUpdated 
                  ? new Date(uploadHistory.lastUpdated).toLocaleString()
                  : 'Never'
                }
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Storage Used:</span>
              <span className="text-white">~2.5 MB</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-6">
        <div className="flex items-center mb-6">
          <Clock className="h-6 w-6 text-primary-500 mr-3" />
          <h2 className="text-xl font-semibold text-white">Recent Activity</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center p-3 bg-dark-700 rounded-lg">
            <div className="w-2 h-2 bg-green-400 rounded-full mr-3"></div>
            <div className="flex-1">
              <p className="text-white text-sm">System started successfully</p>
              <p className="text-dark-400 text-xs">Just now</p>
            </div>
          </div>
          
          {uploadHistory?.lastUpdated && (
            <div className="flex items-center p-3 bg-dark-700 rounded-lg">
              <div className="w-2 h-2 bg-blue-400 rounded-full mr-3"></div>
              <div className="flex-1">
                <p className="text-white text-sm">Player data updated</p>
                <p className="text-dark-400 text-xs">
                  {new Date(uploadHistory.lastUpdated).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
