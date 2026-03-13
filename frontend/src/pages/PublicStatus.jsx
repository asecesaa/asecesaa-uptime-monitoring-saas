import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { Globe, CheckCircle, XCircle, AlertTriangle, Wrench, Clock } from 'lucide-react';

export default function PublicStatus() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await axios.get(`/api/public/status/${slug}`);
        setData(response.data);
      } catch (err) {
        setError('Status page not found');
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, [slug]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'up': return 'bg-green-500';
      case 'down': return 'bg-red-500';
      case 'maintenance': return 'bg-yellow-500';
      default: return 'bg-slate-500';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'up': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'down': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'maintenance': return <Wrench className="w-5 h-5 text-yellow-500" />;
      default: return <Clock className="w-5 h-5 text-slate-500" />;
    }
  };

  const getOverallStatus = () => {
    if (!data?.sites) return 'unknown';
    const hasDown = data.sites.some(s => s.status === 'down');
    const hasMaintenance = data.sites.some(s => s.status === 'maintenance');
    if (hasDown) return 'down';
    if (hasMaintenance) return 'maintenance';
    return 'up';
  };

  const overallStatus = getOverallStatus();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Status Page Not Found</h1>
          <p className="text-slate-400">This status page does not exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Globe className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">{data?.company || 'Company'}</h1>
          <p className="text-slate-400">System Status</p>
        </div>

        <div className={`mb-8 p-6 rounded-xl border ${overallStatus === 'up' ? 'bg-green-500/10 border-green-500/30' : overallStatus === 'down' ? 'bg-red-500/10 border-red-500/30' : 'bg-yellow-500/10 border-yellow-500/30'}`}>
          <div className="flex items-center gap-4">
            <div className={`w-4 h-4 rounded-full ${getStatusColor(overallStatus)} ${overallStatus === 'up' ? 'animate-pulse' : ''}`} />
            <div>
              <h2 className="text-xl font-bold text-white">
                {overallStatus === 'up' ? 'All Systems Operational' : overallStatus === 'down' ? 'Some Systems Down' : 'Maintenance in Progress'}
              </h2>
              <p className="text-sm text-slate-400">Last updated: {new Date().toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="space-y-4 mb-8">
          {data?.sites?.map((site) => (
            <div key={site.id} className="card flex items-center justify-between">
              <div className="flex items-center gap-4">
                {getStatusIcon(site.status)}
                <div>
                  <h3 className="font-semibold text-white">{site.name}</h3>
                  <p className="text-sm text-slate-400">{site.url}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-white">{site.uptimePercentage?.toFixed(1)}%</p>
                <p className="text-sm text-slate-400">uptime</p>
              </div>
            </div>
          ))}
        </div>

        {data?.incidents?.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-white mb-4">Recent Incidents</h2>
            <div className="space-y-4">
              {data.incidents.map((incident) => (
                <div key={incident.id} className="card">
                  <div className="flex items-start gap-4">
                    <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-white">{incident.title}</h3>
                      <p className="text-sm text-slate-400 mt-1">{incident.description}</p>
                      <p className="text-xs text-slate-500 mt-2">{new Date(incident.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-center mt-12 pt-8 border-t border-slate-800">
          <p className="text-sm text-slate-500">Powered by <span className="text-blue-400">UptimeGuard</span></p>
        </div>
      </div>
    </div>
  );
}

