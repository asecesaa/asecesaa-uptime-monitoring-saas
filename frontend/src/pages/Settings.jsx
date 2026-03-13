import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import { User, Lock, Bell, Key, Save, RefreshCw, Mail, MessageSquare, Hash, Globe } from 'lucide-react';

export default function Settings() {
  const { t } = useTranslation();
  const { user, updateUser, fetchProfile } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [profileData, setProfileData] = useState({ name: user?.name || '', email: user?.email || '', company: user?.company || '' });
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [notifSettings, setNotifSettings] = useState({ email: true, telegram: false, slack: false, sms: false });

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await authAPI.updateProfile(profileData);
      updateUser(profileData);
      toast.success(t('settings.saved'));
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    }
    setIsLoading(false);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error(t('errors.passwordMatch'));
      return;
    }
    setIsLoading(true);
    try {
      await authAPI.changePassword({ currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(t('settings.saved'));
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to change password');
    }
    setIsLoading(false);
  };

  const tabs = [
    { id: 'profile', icon: User, label: t('settings.profile') },
    { id: 'security', icon: Lock, label: t('settings.security') },
    { id: 'notifications', icon: Bell, label: t('settings.notifications') },
    { id: 'api', icon: Key, label: t('settings.api') }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-white">{t('settings.title')}</h1>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Tabs */}
        <div className="lg:w-64 space-y-1">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === tab.id ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 card">
          {activeTab === 'profile' && (
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <h2 className="text-lg font-semibold text-white mb-4">{t('settings.profile')}</h2>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('auth.name')}</label>
                <input type="text" value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('auth.email')}</label>
                <input type="email" value={profileData.email} onChange={(e) => setProfileData({ ...profileData, email: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('auth.company')}</label>
                <input type="text" value={profileData.company} onChange={(e) => setProfileData({ ...profileData, company: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" />
              </div>
              <button type="submit" disabled={isLoading} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50">
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {t('settings.save')}
              </button>
            </form>
          )}

          {activeTab === 'security' && (
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <h2 className="text-lg font-semibold text-white mb-4">{t('settings.password')}</h2>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('settings.currentPassword')}</label>
                <input type="password" value={passwordData.currentPassword} onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('settings.newPassword')}</label>
                <input type="password" value={passwordData.newPassword} onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('auth.confirmPassword')}</label>
                <input type="password" value={passwordData.confirmPassword} onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required />
              </div>
              <button type="submit" disabled={isLoading} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50">
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                {t('settings.changePassword')}
              </button>
            </form>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-white mb-4">{t('settings.notifications')}</h2>
              {[
                { key: 'email', icon: Mail, label: t('settings.email') },
                { key: 'telegram', icon: MessageSquare, label: t('settings.telegram') },
                { key: 'slack', icon: Hash, label: t('settings.slack') },
                { key: 'sms', icon: Globe, label: t('settings.sms') }
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-800 transition-colors">
                  <div className="flex items-center gap-3">
                    <item.icon className="w-5 h-5 text-slate-400" />
                    <span className="text-white">{item.label}</span>
                  </div>
                  <input type="checkbox" checked={notifSettings[item.key]} onChange={(e) => setNotifSettings({ ...notifSettings, [item.key]: e.target.checked })} className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-blue-500 focus:ring-blue-500" />
                </label>
              ))}
            </div>
          )}

          {activeTab === 'api' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-white mb-4">{t('settings.api')}</h2>
              <div className="p-4 bg-slate-800/50 rounded-lg">
                <p className="text-slate-400 text-sm mb-3">Manage your API keys for external integrations.</p>
                <a href="/billing" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm">
                  <Key className="w-4 h-4" />
                  {t('plans.upgrade')} to Business
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

