import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { sitesAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Globe, Edit, Trash2, Pause, Play, RefreshCw, CheckCircle, XCircle, Clock, Search } from 'lucide-react';

export default function Websites() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({ name: '', url: '', checkInterval: 60 });

  const { data, isLoading } = useQuery('sites', () => sitesAPI.list());

  const createMutation = useMutation((data) => sitesAPI.create(data), {
    onSuccess: () => {
      queryClient.invalidateQueries('sites');
      setShowModal(false);
      setFormData({ name: '', url: '', checkInterval: 60 });
      toast.success('Website added successfully');
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to add website')
  });

  const deleteMutation = useMutation((id) => sitesAPI.delete(id), {
    onSuccess: () => {
      queryClient.invalidateQueries('sites');
      toast.success('Website deleted successfully');
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to delete')
  });

  const pauseMutation = useMutation((id) => sitesAPI.pause(id), {
    onSuccess: () => queryClient.invalidateQueries('sites'),
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to pause')
  });

  const resumeMutation = useMutation((id) => sitesAPI.resume(id), {
    onSuccess: () => queryClient.invalidateQueries('sites'),
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to resume')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const sites = data?.data?.sites || [];
  const filteredSites = sites.filter(site => 
    site.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    site.url.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusIcon = (status) => {
    switch (status) {
      case 'up': return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'down': return <XCircle className="w-5 h-5 text-red-400" />;
      default: return <Clock className="w-5 h-5 text-yellow-400" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">{t('sites.title')}</h1>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors">
          <Plus className="w-5 h-5" />
          {t('sites.add')}
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <input
          type="text"
          placeholder={t('common.search')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white"
        />
      </div>

      {/* Sites Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : filteredSites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSites.map((site) => (
            <div key={site.id} className="card card-hover">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-slate-700">
                    <Globe className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{site.name}</h3>
                    <p className="text-sm text-slate-400 truncate max-w-[200px]">{site.url}</p>
                  </div>
                </div>
                {getStatusIcon(site.status)}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs text-slate-500">{t('sites.uptime')}</p>
                  <p className="text-lg font-semibold text-white">{site.uptimePercentage?.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('sites.responseTime')}</p>
                  <p className="text-lg font-semibold text-white">{site.avgResponseTime}ms</p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-slate-700">
                <button onClick={() => pauseMutation.mutate(site.id)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors" title={site.isPaused ? t('sites.resume') : t('sites.pause')}>
                  {site.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button onClick={() => deleteMutation.mutate(site.id)} className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <Globe className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">{t('sites.noWebsites')}</h3>
          <p className="text-slate-400 mb-4">{t('sites.addFirst')}</p>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg">
            {t('sites.add')}
          </button>
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-md border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4">{t('sites.add')}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('sites.name')}</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('sites.url')}</label>
                <input
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
                  placeholder="https://example.com"
                  required
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={createMutation.isLoading} className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50">
                  {createMutation.isLoading ? <RefreshCw className="w-5 h-5 animate-spin mx-auto" /> : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

