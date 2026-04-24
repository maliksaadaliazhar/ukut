import React from 'react';
import { X, AlertTriangle } from 'lucide-react';
import Button from './ui/Button';

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", isDanger = true }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-ui-900/40 backdrop-blur-sm transition-opacity" 
                onClick={onClose}
            />
            
            <div className="relative bg-white border border-ui-200 rounded-2xl shadow-xl w-full max-w-[500px] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-start justify-between p-6 pb-2">
                    <div className="flex gap-3">
                        {isDanger && (
                            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                            </div>
                        )}
                        <div>
                            <h3 className="text-xl font-bold text-ui-900 tracking-tight">{title}</h3>
                            <p className="text-ui-500 text-base mt-2 leading-relaxed">
                                {message}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-1.5 -mr-2 -mt-2 text-ui-400 hover:text-ui-900 rounded-xl hover:bg-ui-50 transition-colors shrink-0"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 pt-6 flex justify-end gap-3 mt-2">
                    <Button
                        variant="secondary"
                        onClick={onClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`px-5 text-white ${isDanger ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-600 hover:bg-brand-700'}`}
                    >
                        {confirmText}
                    </Button>
                </div>
            </div>
        </div>
    );
}
