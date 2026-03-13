import { useTranslation } from 'react-i18next';
import { useQuery } from 'react-query';
import { plansAPI } from '../services/api';
import { Check, X, Crown, Zap, Building } from 'lucide-react';

export default function Billing() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery('plans', () => plansAPI.list());

  const plans = data?.data?.plans || [];

  const getIcon = (slug) => {
    switch (slug) {
      case 'free': return <Zap className="w-6 h-6" />;
      case 'pro': return <Crown className="w-6 h-6" />;
      case 'business': return <Building className="w-6 h-6" />;
      default: return <Zap className="w-6 h-6" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-white">Pricing Plans</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-3 text-center py-12">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : (
          plans.map((plan) => (
            <div key={plan.id} className={`card relative ${plan.isPopular ? 'border-blue-500 ring-2 ring-blue-500/20' : ''}`}>
              {plan.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-blue-500 text-white text-xs font-semibold rounded-full">
                  Popular
                </div>
              )}
              <div className="text-center mb-6">
                <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white">
                  {getIcon(plan.slug)}
                </div>
                <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                <div className="mt-2">
                  <span className="text-3xl font-bold text-white">${plan.price}</span>
                  <span className="text-slate-400">/month</span>
                </div>
                <p className="text-sm text-slate-400 mt-2">{plan.description}</p>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Max Websites</span>
                  <span className="text-sm text-white">{plan.maxWebsites === -1 ? 'Unlimited' : plan.maxWebsites}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Check Interval</span>
                  <span className="text-sm text-white">{plan.checkInterval}s</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Status Page</span>
                  {plan.publicStatusPage ? <Check className="w-5 h-5 text-green-400" /> : <X className="w-5 h-5 text-red-400" />}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">White Label</span>
                  {plan.whiteLabel ? <Check className="w-5 h-5 text-green-400" /> : <X className="w-5 h-5 text-red-400" />}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">API Access</span>
                  {plan.apiAccess ? <Check className="w-5 h-5 text-green-400" /> : <X className="w-5 h-5 text-red-400" />}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Team Members</span>
                  <span className="text-sm text-white">{plan.teamMembers === -1 ? 'Unlimited' : plan.teamMembers}</span>
                </div>
              </div>

              <button className={`w-full py-3 rounded-lg font-semibold transition-colors ${plan.slug === 'free' ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white'}`}>
                {plan.slug === 'free' ? 'Current Plan' : 'Upgrade'}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

