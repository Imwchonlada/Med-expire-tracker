
import React from 'react';
import { Medicine } from '../types';
import { getExpiryAnalysis, getStatusColor, formatToAD } from '../utils/dateUtils';
import { Edit2, Trash2, Calendar } from 'lucide-react';

interface MedicineRowProps {
  medicine: Medicine;
  onEdit: (m: Medicine) => void;
  onDelete: (id: string) => void;
  isNew?: boolean;
}

export const MedicineRow: React.FC<MedicineRowProps> = ({ medicine, onEdit, onDelete, isNew }) => {
  const analysis = getExpiryAnalysis(medicine.expiryDate);
  const statusColor = getStatusColor(analysis.status);
  const displayExpiryDate = formatToAD(medicine.expiryDate);

  return (
    <tr className={`hover:bg-blue-50/30 border-b border-slate-50 transition-colors group ${isNew ? 'bg-blue-50/50' : ''}`}>
      <td className="px-4 py-4">
        <div className="flex flex-col">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 uppercase tracking-tight">
            <Calendar size={10} /> วันที่เบิก
          </span>
          <span className="text-sm text-slate-900 font-medium">
            {medicine.issueDate || '-'}
          </span>
          {isNew && (
            <span className="mt-1 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-700 w-fit">
              ใหม่
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-4 text-sm text-slate-600 font-mono tracking-tighter">
        {medicine.productCode}
      </td>
      <td className="px-4 py-4">
        <div className="flex items-start gap-3">
          {/* Status Lamp Indicator - Visible & Animated */}
          <div 
            className={`w-3.5 h-3.5 rounded-full shadow-md mt-1 flex-shrink-0 animate-pulse ${statusColor.split(' ')[0]}`}
            title={analysis.status}
          ></div>
          <div className="flex flex-col">
            <span className="text-sm text-slate-900 font-bold leading-tight break-words">
              {medicine.name}
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] text-slate-400 font-mono">LOT: {medicine.lotNumber || '-'}</span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase ${statusColor}`}>
                {analysis.status}
              </span>
            </div>
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-col">
          <span className="text-sm text-slate-900 font-black">{medicine.quantity}</span>
          <span className="text-[10px] text-slate-400 uppercase font-bold">{medicine.unit}</span>
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-col items-center sm:items-start">
           <span className={`px-3 py-1.5 rounded-xl text-xs font-black shadow-sm inline-block min-w-[110px] text-center ${statusColor}`}>
            {displayExpiryDate}
          </span>
          <span className="text-[10px] mt-1 text-slate-400 font-bold">
            {analysis.daysLeft <= 0 ? 'หมดอายุแล้ว' : `เหลืออีก ${analysis.daysLeft} วัน`}
          </span>
        </div>
      </td>
      <td className="px-4 py-4 text-sm text-center">
        <div className="flex justify-center gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onEdit(medicine);
            }}
            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors bg-blue-50 sm:bg-transparent"
            title="แก้ไข"
          >
            <Edit2 size={16} />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onDelete(medicine.id);
            }}
            className="p-2 text-red-500 hover:bg-red-100 rounded-lg transition-colors bg-red-50 sm:bg-transparent"
            title="ลบ"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  );
};
