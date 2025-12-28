
import React from 'react';
import { Medicine, ExpiryStatus } from '../types';
import { getExpiryAnalysis } from '../utils/dateUtils';

interface DashboardStatsProps {
  medicines: Medicine[];
  onFilterChange?: (status: ExpiryStatus) => void;
  activeFilter?: ExpiryStatus;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({ medicines, onFilterChange, activeFilter }) => {
  const counts = medicines.reduce((acc, med) => {
    const { status } = getExpiryAnalysis(med.expiryDate);
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statItems = [
    { type: ExpiryStatus.EXPIRED, label: 'หมดอายุแล้ว', count: counts[ExpiryStatus.EXPIRED] || 0, color: 'bg-slate-900', textColor: 'text-slate-900' },
    { type: ExpiryStatus.CRITICAL, label: 'เร่งด่วน (≤ 7 วัน)', count: counts[ExpiryStatus.CRITICAL] || 0, color: 'bg-red-500', textColor: 'text-red-500' },
    { type: ExpiryStatus.WARNING, label: 'ระวัง (8-30 วัน)', count: counts[ExpiryStatus.WARNING] || 0, color: 'bg-orange-500', textColor: 'text-orange-500' },
    { type: ExpiryStatus.CAUTION, label: 'เตรียมตัว (31-60 วัน)', count: counts[ExpiryStatus.CAUTION] || 0, color: 'bg-yellow-400', textColor: 'text-yellow-600' },
    { type: ExpiryStatus.STABLE, label: 'ปกติ (61-90 วัน)', count: counts[ExpiryStatus.STABLE] || 0, color: 'bg-green-500', textColor: 'text-green-500' },
    { type: ExpiryStatus.GOOD, label: 'ระยะยาว (91-180 วัน)', count: counts[ExpiryStatus.GOOD] || 0, color: 'bg-blue-500', textColor: 'text-blue-500' },
    { type: ExpiryStatus.SAFE, label: 'ปลอดภัย (> 180 วัน)', count: counts[ExpiryStatus.SAFE] || 0, color: 'bg-slate-200', textColor: 'text-slate-400' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
      {statItems.map((item, idx) => {
        const isActive = activeFilter === item.type;
        return (
          <button 
            key={idx} 
            onClick={() => onFilterChange?.(item.type)}
            className={`
              bg-white p-3 rounded-2xl shadow-sm border transition-all flex flex-col items-center text-center
              ${isActive ? 'ring-2 ring-blue-500 border-blue-100 scale-105 shadow-md' : 'border-slate-100 hover:shadow-md hover:-translate-y-1'}
            `}
          >
            <div className={`w-2.5 h-2.5 rounded-full ${item.color} mb-2 shadow-sm`}></div>
            <span className={`text-xl font-black ${isActive ? item.textColor : 'text-slate-800'}`}>
              {item.count}
            </span>
            <span className={`text-[10px] uppercase font-bold mt-1 leading-tight ${isActive ? item.textColor : 'text-slate-400'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
