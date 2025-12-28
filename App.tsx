
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Medicine, ExpiryStatus } from './types';
import { MedicineRow } from './components/MedicineRow';
import { DashboardStats } from './components/DashboardStats';
import { extractMedicineFromImage } from './services/geminiService';
import { getExpiryAnalysis } from './utils/dateUtils';
import { 
  Camera, Upload, FileSpreadsheet, Plus, Download, X, Search, 
  Loader2, Trash, Save, Database, History, 
  CheckCircle2, AlertTriangle, Filter
} from 'lucide-react';
import * as XLSX from 'xlsx';

const App: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>(() => {
    const saved = localStorage.getItem('medicine_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        console.error("Failed to parse initial data", e);
        return [];
      }
    }
    return [];
  });

  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ExpiryStatus | 'ALL'>('ALL');
  const [lastSaved, setLastSaved] = useState<string | null>(() => {
    return localStorage.getItem('medicine_data') ? new Date().toLocaleTimeString('th-TH') : null;
  });
  const [storageError, setStorageError] = useState(false);
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentEdit, setCurrentEdit] = useState<Medicine | null>(null);
  const [newlyAddedIds, setNewlyAddedIds] = useState<Set<string>>(new Set());
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  useEffect(() => {
    try {
      localStorage.setItem('medicine_data', JSON.stringify(medicines));
      setLastSaved(new Date().toLocaleTimeString('th-TH'));
      setStorageError(false);
    } catch (e) {
      console.error("Storage error:", e);
      setStorageError(true);
    }
  }, [medicines]);

  // Helper function to read file as Data URL
  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Helper function to read Excel file
  const readExcelFile = (file: File): Promise<Medicine[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const parsed: any[] = XLSX.utils.sheet_to_json(sheet);
          
          const items: Medicine[] = parsed.map(item => ({
            id: generateId(),
            issueDate: item['วันที่เบิกยา'] || '',
            productCode: item['รหัสสินค้า'] || '',
            name: item['ชื่อยา'] || '',
            quantity: Number(item['จำนวน']) || 0,
            unit: item['หน่วย'] || '',
            lotNumber: item['เลขล็อต'] || '',
            expiryDate: item['วันหมดอายุ'] || '',
          }));
          resolve(items);
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsBinaryString(file);
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setLoading(true);
    const fileArray = Array.from(files) as File[];
    const allNewItems: Medicine[] = [];
    const newIds = new Set<string>();

    try {
      for (const file of fileArray) {
        const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
        
        if (isExcel) {
          const items = await readExcelFile(file);
          items.forEach(item => {
            allNewItems.push(item);
            newIds.add(item.id);
          });
        } else {
          try {
            const base64 = await readFileAsDataURL(file);
            const { items } = await extractMedicineFromImage(base64);
            items.forEach(item => {
              const itemWithId = { ...item, id: generateId() };
              allNewItems.push(itemWithId);
              newIds.add(itemWithId.id);
            });
          } catch (err) {
            console.error(`Error processing image ${file.name}:`, err);
          }
        }
      }

      if (allNewItems.length > 0) {
        setMedicines(prev => [...prev, ...allNewItems]);
        setNewlyAddedIds(prev => new Set([...prev, ...newIds]));
      } else {
        alert('ไม่พบข้อมูลยาที่สามารถอ่านได้จากไฟล์ที่เลือก');
      }
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการประมวลผลไฟล์');
      console.error(err);
    } finally {
      setLoading(false);
      if (event.target) event.target.value = '';
    }
  };

  const handleBackup = () => {
    const dataStr = JSON.stringify(medicines, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `med_tracker_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          if (confirm(`คุณแน่ใจหรือไม่ว่าต้องการนำเข้าข้อมูล ${parsed.length} รายการ? (ข้อมูลเดิมจะถูกแทนที่)`)) {
            setMedicines(parsed);
          }
        } else {
          alert('รูปแบบไฟล์สำรองไม่ถูกต้อง');
        }
      } catch (err) {
        alert('เกิดข้อผิดพลาดในการอ่านไฟล์สำรอง');
      }
    };
    reader.readAsText(file);
    if (event.target) event.target.value = '';
  };

  const handleExport = () => {
    if (medicines.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(medicines.map(m => ({
      'วันที่เบิกยา': m.issueDate,
      'รหัสสินค้า': m.productCode,
      'ชื่อยา': m.name,
      'จำนวน': m.quantity,
      'หน่วย': m.unit,
      'เลขล็อต': m.lotNumber,
      'วันหมดอายุ': m.expiryDate
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Medicine Expiry");
    XLSX.writeFile(workbook, `medicine_expiry_report.xlsx`);
  };

  const deleteMedicine = (id: string) => {
    if (confirm('ยืนยันการลบรายการนี้?')) {
      setMedicines(prev => prev.filter(m => m.id !== id));
      setNewlyAddedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const openEditModal = (medicine: Medicine) => {
    setCurrentEdit({ ...medicine });
    setIsEditModalOpen(true);
  };

  const openAddModal = () => {
    setCurrentEdit({
      id: generateId(),
      issueDate: '',
      productCode: '',
      name: '',
      quantity: 0,
      unit: '',
      lotNumber: '',
      expiryDate: '',
    });
    setIsEditModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentEdit) {
      const exists = medicines.find(m => m.id === currentEdit.id);
      if (exists) {
        setMedicines(prev => prev.map(m => m.id === currentEdit.id ? currentEdit : m));
      } else {
        setMedicines(prev => [...prev, currentEdit]);
        setNewlyAddedIds(prev => new Set([...prev, currentEdit.id]));
      }
      setIsEditModalOpen(false);
      setCurrentEdit(null);
    }
  };

  const processedMedicines = useMemo(() => {
    const filtered = medicines.filter(m => {
      const matchesSearch = 
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        m.productCode.includes(searchTerm) ||
        m.lotNumber.includes(searchTerm);
      if (!matchesSearch) return false;
      if (statusFilter !== 'ALL') {
        const analysis = getExpiryAnalysis(m.expiryDate);
        return analysis.status === statusFilter;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const analysisA = getExpiryAnalysis(a.expiryDate);
      const analysisB = getExpiryAnalysis(b.expiryDate);
      return analysisA.daysLeft - analysisB.daysLeft;
    });
  }, [medicines, searchTerm, statusFilter]);

  const isAdding = currentEdit ? !medicines.some(m => m.id === currentEdit.id) : false;

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 pb-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-2">
              <span className="p-2 bg-blue-600 rounded-lg text-white shadow-lg shadow-blue-200">
                <FileSpreadsheet size={28} />
              </span>
              ระบบติดตามวันหมดอายุยา
            </h1>
            <p className="text-slate-500 mt-1 font-medium">ติดตามสถานะยาอัตโนมัติ เรียงตามลำดับความเร่งด่วน (ค.ศ.)</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={openAddModal} className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-all shadow-md active:scale-95 font-bold">
              <Plus size={20} /> เพิ่มยา
            </button>
            <button onClick={() => cameraInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all shadow-md active:scale-95">
              <Camera size={20} /> สแกนใบเบิก
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all shadow-md active:scale-95">
              <Upload size={20} /> อัพโหลดหลายไฟล์
            </button>
            
            <div className="h-8 w-[1px] bg-slate-200 mx-1 hidden sm:block"></div>
            
            <button onClick={handleBackup} className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg transition-all shadow-md active:scale-95">
              <Database size={20} /> สำรองข้อมูล
            </button>
            <button onClick={() => backupInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-all shadow-sm active:scale-95">
              <History size={20} /> Restore
            </button>
            
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.pdf,.xlsx,.xls" onChange={handleFileUpload} multiple />
            <input type="file" ref={cameraInputRef} className="hidden" accept="image/*" capture="environment" onChange={handleFileUpload} />
            <input type="file" ref={backupInputRef} className="hidden" accept=".json" onChange={handleRestore} />
          </div>
        </header>

        {/* Dashboard Stats */}
        <DashboardStats 
          medicines={medicines} 
          onFilterChange={(s) => setStatusFilter(prev => prev === s ? 'ALL' : s)} 
          activeFilter={statusFilter === 'ALL' ? undefined : statusFilter}
        />

        {/* Search & Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
          <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-50/50">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="ค้นหาตามชื่อยา, รหัส, ล็อต..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
              {statusFilter !== 'ALL' && (
                <button onClick={() => setStatusFilter('ALL')} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full text-xs font-bold whitespace-nowrap">
                  <Filter size={14} /> แสดงทั้งหมด <X size={14} />
                </button>
              )}
              
              <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md text-sm font-bold whitespace-nowrap">
                <Download size={16} /> Excel
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider font-bold border-b">
                <tr>
                  <th className="px-4 py-4 w-[140px]">ข้อมูลการเบิก</th>
                  <th className="px-4 py-4 w-[120px]">รหัสสินค้า</th>
                  <th className="px-4 py-4">ชื่อยา</th>
                  <th className="px-4 py-4 w-[100px]">จำนวน</th>
                  <th className="px-4 py-4 w-[160px]">วันหมดอายุ (ค.ศ.)</th>
                  <th className="px-4 py-4 text-center w-[100px]">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {processedMedicines.map(m => (
                  <MedicineRow key={m.id} medicine={m} onDelete={deleteMedicine} onEdit={openEditModal} isNew={newlyAddedIds.has(m.id)} />
                ))}
                {processedMedicines.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-20 text-center">
                      {loading ? (
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="animate-spin text-blue-600" size={48} />
                          <p className="text-slate-600 font-bold">กำลังประมวลผลข้อมูลและเรียงลำดับ...</p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 opacity-60">
                          <FileSpreadsheet size={64} className="text-slate-200" />
                          <p className="text-slate-500 font-medium">ไม่พบข้อมูลยา</p>
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-between text-[11px] text-slate-500 z-40 backdrop-blur-md bg-white/80">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Save size={14} className="text-slate-400" />
            <span>สถานะระบบ:</span>
            {storageError ? (
              <span className="flex items-center gap-1 text-red-600 font-bold"><AlertTriangle size={12} /> พื้นที่เต็ม!</span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-600 font-bold"><CheckCircle2 size={12} /> ข้อมูลปลอดภัยและเป็นปัจจุบัน</span>
            )}
          </div>
          <div className="hidden sm:block">บันทึกล่าสุด: {lastSaved || 'ยังไม่มีการบันทึก'}</div>
        </div>
        <div className="flex items-center gap-1"><Database size={12} /><span>จัดเก็บข้อมูลใน Browser (Local Storage)</span></div>
      </footer>

      {isEditModalOpen && currentEdit && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="px-6 py-5 border-b flex justify-between items-center bg-slate-50/80">
              <h2 className="text-xl font-bold text-slate-800">{isAdding ? 'บันทึกยาใหม่' : 'แก้ไขข้อมูลยา'}</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-800"><X size={24} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div className="col-span-2">
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">ชื่อยา <span className="text-red-500">*</span></label>
                  <input required autoFocus className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none" value={currentEdit.name} onChange={(e) => setCurrentEdit({...currentEdit, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">รหัสสินค้า</label>
                  <input className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none" value={currentEdit.productCode} onChange={(e) => setCurrentEdit({...currentEdit, productCode: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">วันที่เบิกยา</label>
                  <input className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none" value={currentEdit.issueDate} onChange={(e) => setCurrentEdit({...currentEdit, issueDate: e.target.value})} placeholder="วว/ดด/ปปปป" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">จำนวน</label>
                  <input type="number" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none" value={currentEdit.quantity} onChange={(e) => setCurrentEdit({...currentEdit, quantity: Number(e.target.value) || 0})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">หน่วย</label>
                  <input className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none" value={currentEdit.unit} onChange={(e) => setCurrentEdit({...currentEdit, unit: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">เลขล็อต</label>
                  <input className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none" value={currentEdit.lotNumber} onChange={(e) => setCurrentEdit({...currentEdit, lotNumber: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">วันหมดอายุ (ค.ศ.) <span className="text-red-500">*</span></label>
                  <input required placeholder="วว/ดด/คศ" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none" value={currentEdit.expiryDate} onChange={(e) => setCurrentEdit({...currentEdit, expiryDate: e.target.value})} />
                </div>
              </div>
              <div className="pt-6 flex gap-3">
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-2xl shadow-xl transition-all active:scale-95">บันทึกข้อมูล</button>
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-8 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-3.5 rounded-2xl transition-all">ยกเลิก</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
