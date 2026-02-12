
import React from 'react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  variant?: 'green' | 'white' | 'red' | 'yellow';
}

const StatCard: React.FC<StatCardProps> = ({ title, value, subtitle, icon, variant = 'white' }) => {
  const getStyles = () => {
    switch (variant) {
      case 'green': return 'bg-green-800 text-white border-green-900';
      case 'red': return 'bg-red-50 text-red-700 border-red-100';
      case 'yellow': return 'bg-amber-50 text-amber-700 border-amber-100';
      default: return 'bg-white text-gray-800 border-gray-100';
    }
  };

  const getIconBg = () => {
    switch (variant) {
      case 'green': return 'bg-green-700 text-white';
      case 'red': return 'bg-red-100 text-red-600';
      case 'yellow': return 'bg-amber-100 text-amber-600';
      default: return 'bg-gray-50 text-green-600';
    }
  };
  
  return (
    <div className={`p-6 rounded-3xl shadow-sm border ${getStyles()} transition-all hover:shadow-md`}>
      <div className="flex justify-between items-start mb-4">
        <h3 className={`text-xs font-bold uppercase tracking-wider ${variant === 'green' ? 'text-green-100' : 'text-gray-400'}`}>{title}</h3>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${getIconBg()}`}>
          <i className={`${icon} text-lg`}></i>
        </div>
      </div>
      <div className="flex flex-col">
        <span className="text-2xl font-black mb-1 tracking-tight">{value}</span>
        <span className={`text-[10px] font-medium ${variant === 'green' ? 'text-green-200' : 'text-gray-400'}`}>{subtitle}</span>
      </div>
    </div>
  );
};

export default StatCard;
