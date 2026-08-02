import { X, RotateCcw } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ResetConfirmModal({ isOpen, onConfirm, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl border border-slate-200/80 p-6 flex flex-col w-full max-w-[450px] transform transition-all select-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="flex items-center gap-2 text-red-600 font-bold text-lg margin-0">
            <RotateCcw size={20} />
            Reset Template
          </h2>
          <button className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer transition-colors" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 my-4">
          Are you sure you want to reset the template back to the default state? This will restore the original brown theme layout and clear all your custom changes, customized headers, and local configurations. This action cannot be undone.
        </p>
        <div className="flex items-center justify-end gap-2.5 mt-4 pt-3 border-t border-slate-100">
          <button className="px-3.5 py-2 bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium cursor-pointer transition-all shadow-xs" onClick={onClose}>
            Cancel
          </button>
          <button 
            className="px-3.5 py-2 bg-red-600 hover:bg-red-700 border border-red-700 text-white rounded-md text-xs font-semibold cursor-pointer transition-all shadow-xs" 
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Reset Template
          </button>
        </div>
      </div>
    </div>
  );
}
