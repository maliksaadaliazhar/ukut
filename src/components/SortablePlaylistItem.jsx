import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from 'react-router-dom';
import { GripVertical, Play, Trash2, AlignLeft, Check, MoreVertical, Edit2 } from 'lucide-react';
import ProgressBar from './ui/ProgressBar';
import Cell from './Cell';
import CellEditor from './CellEditor';

export default function SortablePlaylistItem({
    item,
    index,
    playlistId,
    extractYoutubeId,
    handleRemoveItem,
    handleSaveCell,
    isLast
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: item.id });

    const [isEditing, setIsEditing] = useState(false);

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 20 : 1,
        position: 'relative',
    };

    const isCell = item.type === 'markdown';

    // Guard: skip rendering if this is a video item but the video data is missing (deleted)
    if (!isCell && !item.video) return null;

    const onSave = (updatedCell) => {
        handleSaveCell(updatedCell);
        setIsEditing(false);
    };

    const isCompleted = !isCell && item.video?.is_completed;

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`list-item-row group flex items-start gap-2 sm:gap-4 relative mb-2 ${isDragging ? 'shadow-2xl opacity-90 scale-[1.02] z-50' : ''}`}
        >
            {/* Vertical Line Connector (handled by parent mostly, but we can add connecting logic if needed) */}
            
            {/* Drag Handle */}
            <div 
                {...attributes}
                {...listeners}
                className="drag-handle p-1 sm:p-2 text-ui-300 hover:text-ui-500 mt-2 cursor-grab touch-none shrink-0"
            >
                <GripVertical className="w-4 h-4" />
            </div>
            
            {/* Timeline Node */}
            {isCell ? (
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white border-2 border-brand-500 flex items-center justify-center shrink-0 mt-3 shadow-sm z-10">
                    <div className="w-2 h-2 rounded-full bg-brand-500"></div>
                </div>
            ) : (
                <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-[3px] flex items-center justify-center shrink-0 mt-3 z-10 shadow-sm ${isCompleted ? 'bg-emerald-500 border-white text-white' : 'bg-white border-ui-300'}`}>
                    {isCompleted && <Check className="w-3 h-3" />}
                </div>
            )}
            
            {/* Content Block */}
            {isCell ? (
                <div className="flex-1 min-w-0 bg-white border border-ui-200 shadow-sm rounded-xl p-4 sm:p-6 relative group/card">
                    {/* Edit Actions */}
                    <div className="absolute top-3 right-3 sm:top-4 sm:right-4 opacity-100 md:opacity-0 md:group-hover/card:opacity-100 transition-opacity flex gap-1 sm:gap-2">
                        {!isEditing && (
                            <button 
                                onClick={() => setIsEditing(true)}
                                className="p-1.5 text-ui-400 hover:text-brand-600 hover:bg-brand-50 rounded transition-colors"
                            >
                                <Edit2 className="w-4 h-4" />
                            </button>
                        )}
                        <button 
                            onClick={() => handleRemoveItem(item.id, true)}
                            className="p-1.5 text-ui-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs font-bold text-ui-400 uppercase tracking-wider mb-4 border-b border-ui-100 pb-2">
                        <AlignLeft className="w-3.5 h-3.5" /> Reading Note
                    </div>
                    
                    <div className="w-full">
                        {isEditing ? (
                            <CellEditor
                                cell={item}
                                onSave={onSave}
                                onCancel={() => setIsEditing(false)}
                            />
                        ) : (
                            <Cell
                                cell={item}
                                onEdit={() => setIsEditing(true)}
                                onDelete={() => handleRemoveItem(item.id, true)}
                            />
                        )}
                    </div>
                </div>
            ) : (
                <div className={`flex-1 min-w-0 bg-white border rounded-xl p-2.5 sm:p-3 flex gap-2.5 sm:gap-4 transition-colors shadow-sm cursor-pointer hover:shadow-md group/video ${isCompleted ? 'border-ui-200 opacity-80 hover:opacity-100' : 'border-ui-200 hover:border-ui-300'}`}>
                    <Link
                        to={`/player/${playlistId}?v=${item.video.id}`}
                        className="flex-1 flex flex-col sm:flex-row gap-4 items-start sm:items-center min-w-0"
                    >
                        <div className="w-full sm:w-40 aspect-video bg-ui-100 rounded-lg overflow-hidden relative shrink-0 border border-ui-200">
                            {item.video.source === 'youtube' && extractYoutubeId(item.video.url) ? (
                                <img
                                    src={`https://img.youtube.com/vi/${extractYoutubeId(item.video.url)}/mqdefault.jpg`}
                                    alt={item.video.title}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-ui-100">
                                    <Play className="w-8 h-8 text-ui-400" />
                                </div>
                            )}
                            
                            {/* Duration / Status */}
                            {item.video.duration_seconds > 0 && !isCompleted && (
                                <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
                                    {Math.floor(item.video.duration_seconds / 60)}:{String(item.video.duration_seconds % 60).padStart(2, '0')}
                                </span>
                            )}
                            
                            {/* Progress bar overlay on thumbnail */}
                            {item.video.duration_seconds > 0 && (
                                <div className="absolute bottom-0 left-0 w-full h-1 bg-ui-200">
                                    <div 
                                        className={`h-full ${isCompleted ? 'bg-emerald-500' : 'bg-brand-500'}`} 
                                        style={{ width: `${(item.video.progress_seconds / item.video.duration_seconds) * 100}%` }}
                                    ></div>
                                </div>
                            )}

                            {/* Play overlay */}
                            <div className="absolute inset-0 bg-black/10 flex items-center justify-center opacity-0 group-hover/video:opacity-100 transition-opacity">
                                <div className="w-8 h-8 bg-white/90 rounded-full flex items-center justify-center text-brand-600 shadow-sm">
                                    <Play className="w-4 h-4 ml-0.5 fill-current" />
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 min-w-0 py-1">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="px-2 py-0.5 bg-ui-100 text-ui-600 text-[10px] font-bold rounded uppercase">Video</span>
                            </div>
                            <h4 className={`font-semibold text-sm transition-colors group-hover/video:text-brand-600 line-clamp-2 ${isCompleted ? 'text-ui-900 line-through decoration-ui-400' : 'text-ui-900'}`}>
                                {item.video.title}
                            </h4>
                            <p className="text-xs text-ui-500 mt-1 line-clamp-1">{item.video.description || 'No description'}</p>
                        </div>
                    </Link>

                    {/* Actions */}
                    <button 
                        onClick={() => handleRemoveItem(item.id, false)}
                        className="p-2 text-ui-400 hover:text-red-600 hover:bg-red-50 h-fit rounded opacity-100 md:opacity-0 md:group-hover/video:opacity-100 transition-all shrink-0"
                        title="Remove video"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
