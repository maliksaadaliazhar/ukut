import React from 'react';
import { X, AlertTriangle } from 'lucide-react';
import Button from './ui/Button';

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", isDanger = true }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
                onClick={onClose}
            />
            
            <div className="relative bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] w-full max-w-[500px] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-start justify-between p-6 pb-2">
                    <div className="flex gap-3">
                        {isDanger && (
                            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                            </div>
                        )}
                        <div>
                            <h3 className="text-xl font-bold text-[#F0F0F0] tracking-tight">{title}</h3>
                            <p className="text-[#8B8FA3] text-base mt-2 leading-relaxed">
                                {message}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-1.5 -mr-2 -mt-2 text-[#4E5263] hover:text-white rounded-xl hover:bg-[rgba(255,255,255,0.05)] transition-colors shrink-0"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 pt-6 flex justify-end gap-3 mt-2">
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        className="px-5 text-[#F0F0F0] bg-[#1c1e2a] border border-[rgba(255,255,255,0.06)] hover:bg-[#22253a]"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`px-5 text-white ${isDanger ? 'bg-red-500 hover:bg-red-400' : 'bg-[#F4845F] hover:bg-[#E8A87C]'}`}
                    >
                        {confirmText}
                    </Button>
                </div>
            </div>
        </div>
    );
}
