import { useTranslation } from 'react-i18next';
import { useQuery } from 'react-query';
import { statsAPI } from '../services/api';
import { Globe, CheckCircle, XCircle, Clock, AlertTriangle, TrendingUp, Zap } from 'lucide-react';

export default function Dashboard() {
  const { t } = useTranslation();
  
  const { data, isLoading } = useQuery('dashboardStats', () => statsAPI.dashboard());

  const stats = data?.data?.stats || {
    totalSites: 0,
    sitesUp: 0,
    sitesDown: 0,
    sitesPaused: 0,
    avgUptime: 100,
    avgResponseTime: 0,
    recentIncidents: []
  };

  const statCards = [
    {
      label: t('dashboard.totalWebsites'),
      value: stats.totalSites,
      icon: Globe,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10'
    },
    {
      label: t('dashboard.onlineServices'),
      value: stats.sitesUp,
      icon: CheckCircle,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-500/10'
    },
    {
      label: t('dashboard.offlineServices'),
      value: stats.sitesDown,
      icon: XCircle,
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-500/10'
    },
    {
      label: t('dashboard.avgResponseTime'),
      value: `${stats.avgResponseTime}ms`,
      icon: Clock,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-500/10'
    },
    {
      label: t('dashboard.uptime'),
      value: `${stats.avgUptime}%`,
      icon: TrendingUp,
      color: 'from-emerald-500 to-emerald-600',
      bgColor: 'bg-emerald-500/10'
    }
  ];

  const getStatusColor = () => {
    if (stats.sitesDown > 0) return 'text-red-400';
    if (stats.sitesUp === 0) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getStatusText = () => {
    if (stats.sitesDown > 0) return `${stats.sitesDown} ${t('dashboard.sitesDown')}`;
    if (stats.totalSites === 0) return t('dashboard.allSystemsOperational');
    return t('dashboard.allSystemsOperational');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('dashboard.title')}</h1>
          <p className={`text-sm mt-1 ${getStatusColor()}`}>
            <Zap className="w-4 h-4 inline mr-1" />
            {getStatusText()}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat, index) => (
          <div key={index} className="card card-hover">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400">{stat.label}</p>
                <p className="text-2xl font-bold text-white mt-1">
                  {isLoading ? '-' : stat.value}
                </p>
              </div>
              <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                <stat.icon className={`w-6 h-6 bg-gradient-to-br ${stat.color} text-white p-1 rounded-lg`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Incidents */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">{t('dashboard.recentIncidents')}</h2>
        </div>
        
        {stats.recentIncidents?.length > 0 ? (
          <div className="space-y-3">
            {stats.recentIncidents.map((incident) => (
              <div key={incident.id} className="flex items-center gap-4 p-3 bg-slate-800/50 rounded-lg">
                <div className={`p-2 rounded-lg ${
                  incident.status === 'resolved' ? 'bg-green-500/10' : 'bg-red-500/10'
                }`}>
                  <AlertTriangle className={`w-5 h-5 ${
                    incident.status === 'resolved' ? 'text-green-400' : 'text-red-400'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{incident.title}</p>
                  <p className="text-sm text-slate-400">{incident.site?.name}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  incident.status === 'investigating' ? 'bg-red-500/20 text-red-400' :
                  incident.status === 'identified' ? 'bg-yellow-500/20 text-yellow-400' :
                  incident.status === 'monitoring' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-green-500/20 text-green-400'
                }`}>
                  {t(`incidents.${incident.status}`)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <p className="text-slate-400">{t('dashboard.noIncidents')}</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <a href="/websites" className="card card-hover flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-500/10">
            <Globe className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <p className="text-white font-medium">{t('sites.addFirst')}</p>
            <p className="text-sm text-slate-400">{t('sites.add')}</p>
          </div>
        </a>
        
        <a href="/incidents" className="card card-hover flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-500/10">
            <AlertTriangle className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <p className="text-white font-medium">{t('incidents.title')}</p>
            <p className="text-sm text-slate-400">{t('incidents.createFirst')}</p>
          </div>
        </a>
      </div>
    </div>
  );
}

