import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Shield, Edit2, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await updateProfile(formData);
      if (result.success) {
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Profile update error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      username: user?.username || '',
      email: user?.email || '',
    });
    setIsEditing(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="w-20 h-20 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl font-bold text-white">
            {user?.username?.charAt(0)?.toUpperCase()}
          </span>
        </div>
        <h1 className="text-3xl font-bold text-white">{user?.username}</h1>
        <p className="text-dark-400 mt-2 capitalize">{user?.role} Account</p>
      </div>

      {/* Profile Information */}
      <div className="card p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Profile Information</h2>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="btn-secondary flex items-center"
            >
              <Edit2 className="h-4 w-4 mr-2" />
              Edit Profile
            </button>
          ) : (
            <div className="flex space-x-2">
              <button
                onClick={handleCancel}
                className="btn-secondary flex items-center"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400 h-4 w-4" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className="input pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-200 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400 h-4 w-4" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="input pl-10"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center"
              >
                {loading ? (
                  <>
                    <div className="spinner mr-2"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center p-4 bg-dark-700 rounded-lg">
              <User className="h-5 w-5 text-dark-400 mr-3" />
              <div>
                <div className="text-sm text-dark-400">Username</div>
                <div className="text-white font-medium">{user?.username}</div>
              </div>
            </div>

            <div className="flex items-center p-4 bg-dark-700 rounded-lg">
              <Mail className="h-5 w-5 text-dark-400 mr-3" />
              <div>
                <div className="text-sm text-dark-400">Email Address</div>
                <div className="text-white font-medium">{user?.email}</div>
              </div>
            </div>

            <div className="flex items-center p-4 bg-dark-700 rounded-lg">
              <Shield className="h-5 w-5 text-dark-400 mr-3" />
              <div>
                <div className="text-sm text-dark-400">Account Type</div>
                <div className="text-white font-medium capitalize">{user?.role}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Account Statistics */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Account Statistics</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 bg-dark-700 rounded-lg">
            <div className="text-2xl font-bold text-primary-400">
              {new Date(user?.createdAt).toLocaleDateString()}
            </div>
            <div className="text-sm text-dark-400">Member Since</div>
          </div>
          <div className="text-center p-4 bg-dark-700 rounded-lg">
            <div className="text-2xl font-bold text-green-400">Active</div>
            <div className="text-sm text-dark-400">Account Status</div>
          </div>
        </div>
      </div>

      {/* Security Section */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Security</h3>
        <div className="space-y-4">
          <button className="w-full btn-secondary text-left">
            Change Password
          </button>
          <button className="w-full btn-secondary text-left">
            Two-Factor Authentication
          </button>
          <button className="w-full btn-danger text-left">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
