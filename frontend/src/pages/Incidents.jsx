import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { incidentsAPI, sitesAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, AlertTriangle, CheckCircle, Clock, RefreshCw } from 'lucide-react';

export default function Incidents() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ siteId: '', title: '', description: '', severity: 'medium' });

  const { data: incidentsData, isLoading } = useQuery('incidents', () => incidentsAPI.list());
  const { data: sitesData } = useQuery('sites', () => sitesAPI.list());

  const createMutation = useMutation((data) => incidentsAPI.create(data), {
    onSuccess: () => {
      queryClient.invalidateQueries('incidents');
      setShowModal(false);
      setFormData({ siteId: '', title: '', description: '', severity: 'medium' });
      toast.success('Incident created successfully');
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to create incident')
  });

  const resolveMutation = useMutation((id) => incidentsAPI.resolve(id), {
    onSuccess: () => {
      queryClient.invalidateQueries('incidents');
      toast.success('Incident resolved');
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to resolve')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const incidents = incidentsData?.data?.incidents || [];
  const sites = sitesData?.data?.sites || [];

  const getStatusColor = (status) => {
    switch (status) {
      case 'investigating': return 'bg-red-500/20 text-red-400';
      case 'identified': return 'bg-yellow-500/20 text-yellow-400';
      case 'monitoring': return 'bg-blue-500/20 text-blue-400';
      case 'resolved': return 'bg-green-500/20 text-green-400';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-400';
      case 'high': return 'text-orange-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
      default: return 'text-slate-400';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">{t('incidents.title')}</h1>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors">
          <Plus className="w-5 h-5" />
          {t('incidents.create')}
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : incidents.length > 0 ? (
        <div className="space-y-4">
          {incidents.map((incident) => (
            <div key={incident.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className={`p-2 rounded-lg ${incident.status === 'resolved' ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                    <AlertTriangle className={`w-5 h-5 ${incident.status === 'resolved' ? 'text-green-400' : 'text-red-400'}`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{incident.title}</h3>
                    <p className="text-sm text-slate-400 mt-1">{incident.description}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-sm text-slate-500">{incident.site?.name}</span>
                      <span className={`text-sm ${getSeverityColor(incident.severity)}`}>{t(`incidents.${incident.severity}`)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 text-sm rounded-full ${getStatusColor(incident.status)}`}>
                    {t(`incidents.${incident.status}`)}
                  </span>
                  {incident.status !== 'resolved' && (
                    <button onClick={() => resolveMutation.mutate(incident.id)} className="p-2 text-green-400 hover:bg-green-500/10 rounded-lg transition-colors" title={t('incidents.resolve')}>
                      <CheckCircle className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">{t('incidents.noIncidents')}</h3>
          <p className="text-slate-400">{t('incidents.createFirst')}</p>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-md border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4">{t('incidents.create')}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('sites.title')}</label>
                <select value={formData.siteId} onChange={(e) => setFormData({ ...formData, siteId: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required>
                  <option value="">Select website</option>
                  {sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Title</label>
                <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" rows="3" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">{t('incidents.severity')}</label>
                <select value={formData.severity} onChange={(e) => setFormData({ ...formData, severity: e.target.value })} className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white">
                  <option value="low">{t('incidents.low')}</option>
                  <option value="medium">{t('incidents.medium')}</option>
                  <option value="high">{t('incidents.high')}</option>
                  <option value="critical">{t('incidents.critical')}</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">{t('common.cancel')}</button>
                <button type="submit" disabled={createMutation.isLoading} className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg disabled:opacity-50">
                  {createMutation.isLoading ? <RefreshCw className="w-5 h-5 animate-spin mx-auto" /> : t('common.create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

