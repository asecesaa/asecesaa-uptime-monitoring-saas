import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { statusPageAPI } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { Globe, ExternalLink, Palette, Upload, Link as LinkIcon, Save, RefreshCw } from 'lucide-react';

export default function StatusPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [formData, setFormData] = useState({
    statusPageSlug: user?.statusPageSlug || '',
    brandColor: user?.brandColor || '#3b82f6',
    customDomain: user?.statusPageCustomDomain || ''
  });

  const { data, isLoading } = useQuery('statusPage', () => statusPageAPI.settings());

  const updateMutation = useMutation((data) => statusPageAPI.updateSettings(data), {
    onSuccess: () => {
      queryClient.invalidateQueries('statusPage');
      toast.success(t('settings.saved'));
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to update')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const publicUrl = `${window.location.origin}/status/${formData.statusPageSlug}`;

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-white">{t('statusPage.title')}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Public Status Page</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">{t('statusPage.publicUrl')}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.statusPageSlug}
                  onChange={(e) => setFormData({ ...formData, statusPageSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                  className="flex-1 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
                  placeholder="your-company"
                />
              </div>
              {formData.statusPageSlug && (
                <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-blue-400 mt-2 hover:underline">
                  {publicUrl} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">{t('statusPage.brandColor')}</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={formData.brandColor}
                  onChange={(e) => setFormData({ ...formData, brandColor: e.target.value })}
                  className="w-12 h-10 rounded-lg bg-slate-700 border border-slate-600 cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.brandColor}
                  onChange={(e) => setFormData({ ...formData, brandColor: e.target.value })}
                  className="flex-1 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">{t('statusPage.customDomain')}</label>
              <div className="relative">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={formData.customDomain}
                  onChange={(e) => setFormData({ ...formData, customDomain: e.target.value })}
                  className="w-full pl-10 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
                  placeholder="status.yourcompany.com"
                />
              </div>
            </div>

            <button type="submit" disabled={updateMutation.isLoading} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50">
              {updateMutation.isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {t('settings.save')}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Preview</h2>
          <div className="bg-slate-900 rounded-lg p-6 border border-slate-700">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{user?.company || user?.name || 'Your Company'}</h3>
                <p className="text-xs text-slate-400">Status Page</p>
              </div>
            </div>
            
            <div className="space-y-3">
              {[
                { name: 'Website', status: 'up', uptime: 99.9 },
                { name: 'API', status: 'up', uptime: 99.99 },
                { name: 'Database', status: 'maintenance', uptime: 100 }
              ].map((service, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${service.status === 'up' ? 'bg-green-500' : service.status === 'down' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                    <span className="text-white">{service.name}</span>
                  </div>
                  <span className="text-sm text-slate-400">{service.uptime}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

