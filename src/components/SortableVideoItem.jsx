import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from 'react-router-dom';
import { GripVertical, Play, Trash2 } from 'lucide-react';
import Button from './ui/Button';
import ProgressBar from './ui/ProgressBar';
import ProgressBadge from './ui/ProgressBadge';

export default function SortableVideoItem({
    pv,
    index,
    playlistId,
    extractYoutubeId,
    handleRemoveVideo,
    isLast
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: pv.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 2 : 1,
        position: 'relative',
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 transition-colors group bg-[#161821] ${!isLast ? 'border-b border-[rgba(255,255,255,0.04)]' : ''
                } ${isDragging ? 'shadow-2xl ring-2 ring-[rgba(244,132,95,0.5)] opacity-90 bg-[#1c1e2a]' : 'hover:bg-[rgba(255,255,255,0.02)]'}`}
        >
            {/* Drag Handle & Number */}
            <div className="flex items-center gap-3 w-full sm:w-auto text-[#4E5263]">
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

            {/* Thumbnail and Details encapsulated in a Link */}
            <Link
                to={`/player/${playlistId}?v=${pv.video.id}`}
                className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0"
            >
                <div className="w-full sm:w-40 aspect-video bg-[#0c0d10] rounded-lg overflow-hidden relative shrink-0 border border-[rgba(255,255,255,0.06)]">
                    {pv.video.source === 'youtube' && extractYoutubeId(pv.video.url) ? (
                        <img
                            src={`https://img.youtube.com/vi/${extractYoutubeId(pv.video.url)}/mqdefault.jpg`}
                            alt={pv.video.title}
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
                    {pv.video.duration_seconds > 0 && (
                        <ProgressBar 
                            progress={(pv.video.progress_seconds / pv.video.duration_seconds) * 100} 
                            variant="thumbnail" 
                        />
                    )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <h4 className="text-[#F0F0F0] font-medium text-lg mb-1 truncate group-hover:text-[#F4845F] transition-colors">
                        {pv.video.title}
                    </h4>
                    <p className="text-[#4E5263] text-sm truncate" title={pv.video.description || 'No description'}>
                        {pv.video.source.toUpperCase()} • {pv.video.description || 'No description provided.'}
                    </p>
                    {pv.video.duration_seconds > 0 && (
                        <div className="mt-2 w-full max-w-xs flex items-center gap-3">
                            <ProgressBadge 
                                progress={(pv.video.progress_seconds / pv.video.duration_seconds) * 100} 
                                progressSeconds={pv.video.progress_seconds}
                                isCompleted={pv.video.is_completed} 
                            />
                            <div className="flex-1">
                                <ProgressBar 
                                    progress={(pv.video.progress_seconds / pv.video.duration_seconds) * 100} 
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
                onClick={() => handleRemoveVideo(pv.id)}
                className="p-3 sm:opacity-0 group-hover:opacity-100 shrink-0 relative z-10"
                title="Remove from playlist"
            >
                <Trash2 className="w-5 h-5" />
            </Button>
        </div>
    );
}
