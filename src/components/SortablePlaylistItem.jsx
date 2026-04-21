import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from 'react-router-dom';
import { GripVertical, Play, Trash2 } from 'lucide-react';
import Button from './ui/Button';
import ProgressBar from './ui/ProgressBar';
import ProgressBadge from './ui/ProgressBadge';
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
        zIndex: isDragging ? 2 : 1,
        position: 'relative',
    };

    const isCell = item.type === 'markdown' || item.type === 'text';

    const onSave = (updatedCell) => {
        handleSaveCell(updatedCell);
        setIsEditing(false);
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`flex flex-col sm:flex-row items-stretch sm:items-center p-0 transition-colors group bg-[#161821] overflow-hidden ${isCell ? 'my-2 rounded-xl border border-[rgba(255,255,255,0.04)]' : ''} ${!isLast && !isCell ? 'border-b border-[rgba(255,255,255,0.04)]' : ''
                } ${isDragging ? 'shadow-2xl ring-2 ring-[rgba(244,132,95,0.5)] opacity-90 bg-[#1c1e2a]' : 'hover:bg-[rgba(255,255,255,0.02)]'}`}
        >
            {/* Drag Handle & Number */}
            <div className="flex items-center gap-3 w-full sm:w-auto text-[#4E5263] p-4 shrink-0 border-r border-transparent group-hover:border-[rgba(255,255,255,0.02)]">
                <div
                    {...attributes}
                    {...listeners}
                    className="cursor-grab hover:text-[#F4845F] p-1 -ml-1 touch-none"
                    title="Drag to reorder"
                >
                    <GripVertical className={`w-5 h-5 transition-opacity ${isDragging ? 'opacity-100 text-[#F4845F]' : 'opacity-0 group-hover:opacity-100 hidden sm:block'}`} />
                </div>
                <span className="font-mono text-sm w-4 text-center text-[#4E5263]">{index + 1}</span>
            </div>

            {/* Inner Content */}
            <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center min-w-0">
                {isCell ? (
                    <div className="flex-1 w-full relative min-h-[96px] bg-[#13141a] border-l-2 border-[#E8A87C]/20 py-2">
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
                ) : (
                    <>
                        <Link
                            to={`/player/${playlistId}?v=${item.video.id}`}
                            className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0 p-4"
                        >
                            <div className="w-full sm:w-40 aspect-video bg-[#0c0d10] rounded-lg overflow-hidden relative shrink-0 border border-[rgba(255,255,255,0.06)]">
                                {item.video.source === 'youtube' && extractYoutubeId(item.video.url) ? (
                                    <img
                                        src={`https://img.youtube.com/vi/${extractYoutubeId(item.video.url)}/mqdefault.jpg`}
                                        alt={item.video.title}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-[#1c1e2a]">
                                        <Play className="w-8 h-8 text-[#4E5263]" />
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Play className="w-10 h-10 text-white/80 fill-current" />
                                </div>
                                {item.video.duration_seconds > 0 && (
                                    <ProgressBar
                                        progress={(item.video.progress_seconds / item.video.duration_seconds) * 100}
                                        variant="thumbnail"
                                    />
                                )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <h4 className="text-[#F0F0F0] font-medium text-lg mb-1 truncate group-hover:text-[#F4845F] transition-colors">
                                    {item.video.title}
                                </h4>
                                <p className="text-[#4E5263] text-sm truncate" title={item.video.description || 'No description'}>
                                    {item.video.source.toUpperCase()} • {item.video.description || 'No description provided.'}
                                </p>
                                {item.video.duration_seconds > 0 && (
                                    <div className="mt-2 w-full max-w-xs flex items-center gap-3">
                                        <ProgressBadge
                                            progress={(item.video.progress_seconds / item.video.duration_seconds) * 100}
                                            progressSeconds={item.video.progress_seconds}
                                            isCompleted={item.video.is_completed}
                                        />
                                        <div className="flex-1">
                                            <ProgressBar
                                                progress={(item.video.progress_seconds / item.video.duration_seconds) * 100}
                                                variant="detailed"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Link>

                        {/* Actions */}
                        <Button
                            variant="ghostDanger"
                            size="icon"
                            onClick={() => handleRemoveItem(item.id, false)}
                            className="p-3 m-4 sm:opacity-0 group-hover:opacity-100 shrink-0 relative z-10 self-center"
                            title="Remove video from playlist"
                        >
                            <Trash2 className="w-5 h-5" />
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}
