import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Plus,
  Search,
  Folder,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  MoreVertical,
  MessageSquare,
  Trash2,
  Edit2,
  FolderInput,
  Pin,
  X,
  Briefcase,
  GraduationCap,
  Heart,
  Code2,
  Sparkles,
  Target,
  BookOpen,
  Database,
  User,
  Check,
  GripVertical,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChatFolder, ChatSession } from '@/lib/chatStorage';

interface JarvisChatSidebarProps {
  folders: ChatFolder[];
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onNewChat: (folderId?: string | null) => void;
  onCreateFolder: (name: string, icon?: string) => void;
  onRenameFolder: (folderId: string, newName: string) => void;
  onDeleteFolder: (folderId: string, deleteChats: boolean) => void;
  onDeleteSession: (sessionId: string) => void;
  onRenameSession: (sessionId: string, newTitle: string) => void;
  onMoveSession: (sessionId: string, targetFolderId: string | null) => void;
  onTogglePinSession: (sessionId: string) => void;
  onClose?: () => void;
  isCompactMode?: boolean;
}

const FOLDER_ICONS: Record<string, React.ElementType> = {
  folder: Folder,
  briefcase: Briefcase,
  'graduation-cap': GraduationCap,
  heart: Heart,
  code: Code2,
  sparkles: Sparkles,
  target: Target,
  book: BookOpen,
};

export const JarvisChatSidebar: React.FC<JarvisChatSidebarProps> = ({
  folders,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onDeleteSession,
  onRenameSession,
  onMoveSession,
  onTogglePinSession,
  onClose,
  isCompactMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isProjectsCollapsed, setIsProjectsCollapsed] = useState(false);
  const [expandedFolderIds, setExpandedFolderIds] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    folders.forEach(f => {
      map[f.id] = true;
    });
    return map;
  });

  // Drag and drop states
  const [draggedSessionId, setDraggedSessionId] = useState<string | null>(null);
  const [pointerDragSession, setPointerDragSession] = useState<ChatSession | null>(null);
  const [dragCursorPos, setDragCursorPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragCursorPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wasDraggingRef = useRef(false);

  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [isDragOverChats, setIsDragOverChats] = useState(false);
  const [movingSession, setMovingSession] = useState<ChatSession | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Mouse wheel scrolling while dragging (pointer drag or html5 drag)
  useEffect(() => {
    if (!pointerDragSession && !draggedSessionId) return;

    const handleWheel = (e: WheelEvent) => {
      const container = scrollContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const pos = dragCursorPosRef.current;

      const isInsideSidebar =
        (pos.x === 0 && pos.y === 0) ||
        (pos.x >= rect.left - 40 &&
          pos.x <= rect.right + 40 &&
          pos.y >= rect.top - 20 &&
          pos.y <= rect.bottom + 20);

      if (isInsideSidebar) {
        e.preventDefault();
        // Dampen wheel scroll speed by ~55% for smooth, controlled targeting
        container.scrollTop += e.deltaY * 0.45;
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    return () => {
      window.removeEventListener('wheel', handleWheel, { capture: true });
    };
  }, [Boolean(pointerDragSession), Boolean(draggedSessionId)]);

  // Edge auto-scrolling while dragging (smooth, controlled speed)
  useEffect(() => {
    if (!pointerDragSession && !draggedSessionId) return;

    let animationFrameId: number;

    const scrollLoop = () => {
      const container = scrollContainerRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        const pos = dragCursorPosRef.current;

        if (
          pos.x >= rect.left - 40 &&
          pos.x <= rect.right + 40 &&
          pos.y >= rect.top - 10 &&
          pos.y <= rect.bottom + 10
        ) {
          const edgeZone = 45; // reduced px threshold for precision
          const distTop = pos.y - rect.top;
          const distBottom = rect.bottom - pos.y;

          if (distTop >= 0 && distTop < edgeZone) {
            const factor = (edgeZone - distTop) / edgeZone;
            // Gentle scroll speed: 1 to 6 px per frame
            container.scrollTop -= Math.max(1, Math.round(factor * 6));
          } else if (distBottom >= 0 && distBottom < edgeZone) {
            const factor = (edgeZone - distBottom) / edgeZone;
            container.scrollTop += Math.max(1, Math.round(factor * 6));
          }
        }
      }
      animationFrameId = requestAnimationFrame(scrollLoop);
    };

    animationFrameId = requestAnimationFrame(scrollLoop);
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [Boolean(pointerDragSession), Boolean(draggedSessionId)]);

  // Pointer-based drag initiation (bypasses browser OS drag loop so wheel events always fire)
  const handleSessionPointerDown = (session: ChatSession, e: React.PointerEvent) => {
    if (e.button !== 0) return; // Only primary mouse button
    const target = e.target as HTMLElement;
    if (target.closest('button, [role="button"], input, .no-drag')) return;

    const startX = e.clientX;
    const startY = e.clientY;
    let isDraggingActive = false;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
      if (!isDraggingActive && dist > 5) {
        isDraggingActive = true;
        setPointerDragSession(session);
        setDraggedSessionId(session.id);
      }

      if (isDraggingActive) {
        dragCursorPosRef.current = { x: moveEvent.clientX, y: moveEvent.clientY };
        setDragCursorPos({ x: moveEvent.clientX, y: moveEvent.clientY });

        const elem = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY);
        const folderElem = elem?.closest('[data-folder-drop-id]');
        const unfiledElem = elem?.closest('[data-unfiled-drop-zone]');

        if (folderElem) {
          const folderId = folderElem.getAttribute('data-folder-drop-id');
          setDragOverFolderId(folderId);
          setIsDragOverChats(false);
        } else if (unfiledElem) {
          setDragOverFolderId(null);
          setIsDragOverChats(true);
        } else {
          setDragOverFolderId(null);
          setIsDragOverChats(false);
        }
      }
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);

      if (isDraggingActive) {
        wasDraggingRef.current = true;
        setTimeout(() => {
          wasDraggingRef.current = false;
        }, 120);

        const elem = document.elementFromPoint(upEvent.clientX, upEvent.clientY);
        const folderElem = elem?.closest('[data-folder-drop-id]');
        const unfiledElem = elem?.closest('[data-unfiled-drop-zone]');

        if (folderElem) {
          const folderId = folderElem.getAttribute('data-folder-drop-id');
          if (folderId) {
            onMoveSession(session.id, folderId);
            setExpandedFolderIds(prev => ({ ...prev, [folderId]: true }));
          }
        } else if (unfiledElem) {
          onMoveSession(session.id, null);
        }

        setPointerDragSession(null);
        setDraggedSessionId(null);
        setDragOverFolderId(null);
        setIsDragOverChats(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  // Inline folder creation
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderIcon, setNewFolderIcon] = useState('folder');
  const createFolderInputRef = useRef<HTMLInputElement>(null);

  // Inline renaming
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingSessionTitle, setEditingSessionTitle] = useState('');

  useEffect(() => {
    if (isCreatingFolder) {
      createFolderInputRef.current?.focus();
    }
  }, [isCreatingFolder]);

  const toggleFolder = (folderId: string) => {
    setExpandedFolderIds(prev => ({
      ...prev,
      [folderId]: !prev[folderId],
    }));
  };

  const handleStartCreateFolder = () => {
    setIsCreatingFolder(true);
    setNewFolderName('');
    setNewFolderIcon('folder');
  };

  const handleCommitCreateFolder = () => {
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim(), newFolderIcon);
    }
    setIsCreatingFolder(false);
    setNewFolderName('');
  };

  const handleStartRenameFolder = (folder: ChatFolder) => {
    setEditingFolderId(folder.id);
    setEditingFolderName(folder.name);
  };

  const handleCommitRenameFolder = (folderId: string) => {
    if (editingFolderName.trim()) {
      onRenameFolder(folderId, editingFolderName.trim());
    }
    setEditingFolderId(null);
  };

  const handleStartRenameSession = (session: ChatSession) => {
    setEditingSessionId(session.id);
    setEditingSessionTitle(session.title);
  };

  const handleCommitRenameSession = (sessionId: string) => {
    if (editingSessionTitle.trim()) {
      onRenameSession(sessionId, editingSessionTitle.trim());
    }
    setEditingSessionId(null);
  };

  // Filtered lists
  const query = searchQuery.toLowerCase().trim();

  // Group sessions by folder
  const { folderSessionsMap, unfiledSessions, pinnedSessions } = useMemo(() => {
    const map: Record<string, ChatSession[]> = {};
    folders.forEach(f => {
      map[f.id] = [];
    });

    const unfiled: ChatSession[] = [];
    const pinned: ChatSession[] = [];

    sessions.forEach(session => {
      const matchesSearch =
        !query ||
        session.title.toLowerCase().includes(query) ||
        session.messages.some(m => m.content.toLowerCase().includes(query));

      if (!matchesSearch) return;

      if (session.isPinned) {
        pinned.push(session);
      }

      if (session.folderId && map[session.folderId]) {
        map[session.folderId].push(session);
      } else {
        unfiled.push(session);
      }
    });

    return {
      folderSessionsMap: map,
      unfiledSessions: unfiled,
      pinnedSessions: pinned,
    };
  }, [folders, sessions, query]);

  const renderFolderIcon = (iconName?: string, className: string = 'w-4 h-4') => {
    const IconComp = (iconName && FOLDER_ICONS[iconName]) || Folder;
    return <IconComp className={className} />;
  };

  return (
    <div className="flex flex-col h-full w-full bg-background/95 backdrop-blur-xl border-r border-neon-cyan/20 select-none text-foreground text-xs overflow-hidden">
      {/* Top Header / Actions */}
      <div className="p-3 border-b border-neon-cyan/15 space-y-2 flex-shrink-0 bg-muted/10">
        <div className="flex items-center justify-between gap-1.5">
          {/* New Chat Button */}
          <button
            onClick={() => {
              onNewChat(null);
              if (isCompactMode && onClose) onClose();
            }}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-neon-cyan/15 hover:bg-neon-cyan/25 border border-neon-cyan/40 text-neon-cyan font-medium text-xs shadow-[0_0_12px_rgba(0,243,255,0.15)] transition-all cursor-pointer group active:scale-[0.98]"
            title="Start a new chat session"
          >
            <Plus className="w-4 h-4 transition-transform group-hover:rotate-90" />
            <span>New Chat</span>
          </button>

          {isCompactMode && onClose && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
              title="Close Sessions Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/60" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search chats & folders..."
            className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-muted/20 border border-muted/30 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Navigation Tree */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-2 py-2 space-y-4 min-h-0 pr-1 overscroll-contain select-none"
      >
        {/* Pinned Chats Section */}
        {pinnedSessions.length > 0 && !query && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] uppercase font-mono tracking-wider text-muted-foreground/70">
              <Pin className="w-3 h-3 text-neon-cyan" />
              <span>Pinned</span>
            </div>
            <div className="space-y-0.5">
              {pinnedSessions.map(session => (
                <ChatSessionItem
                  key={'pinned-' + session.id}
                  session={session}
                  isActive={session.id === activeSessionId}
                  isDragging={draggedSessionId === session.id}
                  folders={folders}
                  isEditing={editingSessionId === session.id}
                  editingTitle={editingSessionTitle}
                  setEditingTitle={setEditingSessionTitle}
                  onCommitRename={() => handleCommitRenameSession(session.id)}
                  onCancelRename={() => setEditingSessionId(null)}
                  onStartRename={() => handleStartRenameSession(session)}
                  onSelect={() => {
                    if (wasDraggingRef.current) return;
                    onSelectSession(session.id);
                    if (isCompactMode && onClose) onClose();
                  }}
                  onDelete={() => onDeleteSession(session.id)}
                  onMove={targetFolderId => onMoveSession(session.id, targetFolderId)}
                  onTogglePin={() => onTogglePinSession(session.id)}
                  onOpenMoveModal={() => setMovingSession(session)}
                  onPointerDown={e => handleSessionPointerDown(session, e)}
                  onDragStart={() => setDraggedSessionId(session.id)}
                  onDragEnd={() => setDraggedSessionId(null)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Projects / Folders Section */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2 py-1 text-[10px] uppercase font-mono tracking-wider text-muted-foreground/70 group">
            <button
              onClick={() => setIsProjectsCollapsed(c => !c)}
              className="flex items-center gap-1.5 hover:text-foreground transition-colors cursor-pointer"
            >
              {isProjectsCollapsed ? (
                <ChevronRight className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
              <span>Projects / Folders ({folders.length})</span>
            </button>
            <button
              onClick={handleStartCreateFolder}
              className="opacity-70 hover:opacity-100 hover:text-neon-cyan p-0.5 rounded transition-all cursor-pointer"
              title="Add New Folder / Project"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Inline Folder Creation */}
          {isCreatingFolder && (
            <div className="px-2 py-1.5 bg-muted/20 rounded-lg border border-neon-cyan/30 flex items-center gap-1.5 animate-in fade-in duration-150">
              <Folder className="w-3.5 h-3.5 text-neon-cyan flex-shrink-0" />
              <input
                ref={createFolderInputRef}
                type="text"
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleCommitCreateFolder();
                  if (e.key === 'Escape') setIsCreatingFolder(false);
                }}
                onBlur={handleCommitCreateFolder}
                placeholder="Folder name..."
                className="w-full bg-transparent text-xs text-foreground focus:outline-none placeholder:text-muted-foreground/50"
              />
              <button
                onClick={handleCommitCreateFolder}
                className="text-neon-cyan hover:text-neon-cyan/80 p-0.5 cursor-pointer"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                onClick={() => setIsCreatingFolder(false)}
                className="text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Folders List with Drag & Drop */}
          {!isProjectsCollapsed && (
            <div className="space-y-0.5">
              {folders.map(folder => {
                const folderChats = folderSessionsMap[folder.id] || [];
                const isExpanded = Boolean(expandedFolderIds[folder.id]);
                const isEditing = editingFolderId === folder.id;
                const isDragOverThis = dragOverFolderId === folder.id;

                return (
                  <div
                    key={folder.id}
                    className="space-y-0.5"
                    onDragOver={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOverFolderId(folder.id);
                    }}
                    onDragLeave={e => {
                      e.preventDefault();
                      if (dragOverFolderId === folder.id) {
                        setDragOverFolderId(null);
                      }
                    }}
                    onDrop={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOverFolderId(null);
                      const sessionId = e.dataTransfer.getData('text/plain') || draggedSessionId;
                      if (sessionId) {
                        onMoveSession(sessionId, folder.id);
                        setExpandedFolderIds(prev => ({ ...prev, [folder.id]: true }));
                      }
                      setDraggedSessionId(null);
                    }}
                  >
                    {/* Folder Row */}
                    <div
                      data-folder-drop-id={folder.id}
                      className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${isDragOverThis
                          ? 'border-2 border-dashed border-neon-cyan bg-neon-cyan/25 shadow-[0_0_15px_rgba(0,243,255,0.35)] scale-[1.01]'
                          : 'hover:bg-muted/25 border border-transparent'
                        }`}
                      onClick={() => !isEditing && toggleFolder(folder.id)}
                      title={`Folder: ${folder.name} (Drop chat here to move)`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            toggleFolder(folder.id);
                          }}
                          className="text-muted-foreground hover:text-foreground p-0.5 rounded cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                        </button>
                        <span className="text-neon-cyan/80 flex-shrink-0">
                          {isExpanded
                            ? <FolderOpen className="w-3.5 h-3.5" />
                            : renderFolderIcon(folder.icon, 'w-3.5 h-3.5')}
                        </span>

                        {isEditing ? (
                          <input
                            type="text"
                            value={editingFolderName}
                            autoFocus
                            onClick={e => e.stopPropagation()}
                            onChange={e => setEditingFolderName(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') handleCommitRenameFolder(folder.id);
                              if (e.key === 'Escape') setEditingFolderId(null);
                            }}
                            onBlur={() => handleCommitRenameFolder(folder.id)}
                            className="bg-muted/40 text-foreground px-1 py-0.5 rounded border border-neon-cyan/40 text-xs w-full focus:outline-none"
                          />
                        ) : (
                          <span
                            className="truncate font-medium text-foreground/90 select-none"
                            onDoubleClick={e => {
                              e.stopPropagation();
                              handleStartRenameFolder(folder);
                            }}
                            title="Click to toggle • Double-click to rename"
                          >
                            {folder.name}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        {isDragOverThis ? (
                          <span className="text-[9px] font-mono text-neon-cyan font-bold uppercase animate-pulse">
                            DROP HERE
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground/50 font-mono">
                            {folderChats.length}
                          </span>
                        )}

                        {/* Folder Action Menu */}
                        <div
                          className="flex items-center no-drag"
                          onClick={e => e.stopPropagation()}
                          onMouseDown={e => e.stopPropagation()}
                          onPointerDown={e => e.stopPropagation()}
                        >
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                draggable={false}
                                onClick={e => e.stopPropagation()}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:text-neon-cyan rounded hover:bg-muted/30 transition-all cursor-pointer"
                                title="Folder Options"
                              >
                                <MoreVertical className="w-3 h-3" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 bg-background/95 backdrop-blur-md border border-neon-cyan/30 shadow-2xl z-[100]">
                              <DropdownMenuItem
                                onClick={e => {
                                  e.stopPropagation();
                                  onNewChat(folder.id);
                                  if (!isExpanded) toggleFolder(folder.id);
                                  if (isCompactMode && onClose) onClose();
                                }}
                                className="cursor-pointer gap-2 text-xs"
                              >
                                <Plus className="w-3.5 h-3.5 text-neon-cyan" />
                                <span>New Chat Here</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={e => {
                                  e.stopPropagation();
                                  handleStartRenameFolder(folder);
                                }}
                                className="cursor-pointer gap-2 text-xs"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span>Rename Folder</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator className="bg-neon-cyan/15" />
                              <DropdownMenuItem
                                onClick={e => {
                                  e.stopPropagation();
                                  onDeleteFolder(folder.id, false);
                                }}
                                className="cursor-pointer gap-2 text-xs text-red-400 hover:text-red-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Folder (Keep chats)</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={e => {
                                  e.stopPropagation();
                                  onDeleteFolder(folder.id, true);
                                }}
                                className="cursor-pointer gap-2 text-xs text-red-400 hover:text-red-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete All in Folder</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </div>

                    {/* Nested Chats inside Folder */}
                    {isExpanded && (
                      <div className="pl-5 space-y-0.5 border-l border-muted/20 ml-3.5">
                        {folderChats.length === 0 ? (
                          <div className="px-2 py-1 text-[11px] text-muted-foreground/40 italic flex items-center justify-between">
                            <span>No chats yet</span>
                            <button
                              onClick={() => {
                                onNewChat(folder.id);
                                if (isCompactMode && onClose) onClose();
                              }}
                              className="text-neon-cyan hover:underline text-[10px]"
                            >
                              + New
                            </button>
                          </div>
                        ) : (
                          folderChats.map(session => (
                            <ChatSessionItem
                              key={session.id}
                              session={session}
                              isActive={session.id === activeSessionId}
                              isDragging={draggedSessionId === session.id}
                              folders={folders}
                              isEditing={editingSessionId === session.id}
                              editingTitle={editingSessionTitle}
                              setEditingTitle={setEditingSessionTitle}
                              onCommitRename={() => handleCommitRenameSession(session.id)}
                              onCancelRename={() => setEditingSessionId(null)}
                              onStartRename={() => handleStartRenameSession(session)}
                              onSelect={() => {
                                if (wasDraggingRef.current) return;
                                onSelectSession(session.id);
                                if (isCompactMode && onClose) onClose();
                              }}
                              onDelete={() => onDeleteSession(session.id)}
                              onMove={targetFolderId => onMoveSession(session.id, targetFolderId)}
                              onTogglePin={() => onTogglePinSession(session.id)}
                              onOpenMoveModal={() => setMovingSession(session)}
                              onPointerDown={e => handleSessionPointerDown(session, e)}
                              onDragStart={() => setDraggedSessionId(session.id)}
                              onDragEnd={() => setDraggedSessionId(null)}
                            />
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Regular / Unfiled Chats Section (Also Drop Target for moving chats out of folders) */}
        <div
          data-unfiled-drop-zone="true"
          className={`space-y-1 p-1 rounded-xl transition-all ${isDragOverChats
              ? 'border-2 border-dashed border-neon-cyan bg-neon-cyan/20 shadow-[0_0_15px_rgba(0,243,255,0.3)]'
              : 'border border-transparent'
            }`}
          onDragOver={e => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOverChats(true);
          }}
          onDragLeave={e => {
            e.preventDefault();
            setIsDragOverChats(false);
          }}
          onDrop={e => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOverChats(false);
            const sessionId = e.dataTransfer.getData('text/plain') || draggedSessionId;
            if (sessionId) {
              onMoveSession(sessionId, null);
            }
            setDraggedSessionId(null);
          }}
        >
          <div className="px-2 py-1 text-[10px] uppercase font-mono tracking-wider text-muted-foreground/70 flex items-center justify-between">
            <span>Chats ({unfiledSessions.length})</span>
            {isDragOverChats && (
              <span className="text-[9px] text-neon-cyan font-bold uppercase animate-pulse">
                DROP TO UNFILE
              </span>
            )}
          </div>

          <div className="space-y-0.5">
            {unfiledSessions.length === 0 ? (
              <div className="px-2.5 py-2 text-[11px] text-muted-foreground/40 italic">
                {query ? 'No matching chats' : 'No unfiled chats (Drag any chat here to move to main Chats)'}
              </div>
            ) : (
              unfiledSessions.map(session => (
                <ChatSessionItem
                  key={session.id}
                  session={session}
                  isActive={session.id === activeSessionId}
                  isDragging={draggedSessionId === session.id}
                  folders={folders}
                  isEditing={editingSessionId === session.id}
                  editingTitle={editingSessionTitle}
                  setEditingTitle={setEditingSessionTitle}
                  onCommitRename={() => handleCommitRenameSession(session.id)}
                  onCancelRename={() => setEditingSessionId(null)}
                  onStartRename={() => handleStartRenameSession(session)}
                  onSelect={() => {
                    if (wasDraggingRef.current) return;
                    onSelectSession(session.id);
                    if (isCompactMode && onClose) onClose();
                  }}
                  onDelete={() => onDeleteSession(session.id)}
                  onMove={targetFolderId => onMoveSession(session.id, targetFolderId)}
                  onTogglePin={() => onTogglePinSession(session.id)}
                  onOpenMoveModal={() => setMovingSession(session)}
                  onPointerDown={e => handleSessionPointerDown(session, e)}
                  onDragStart={() => setDraggedSessionId(session.id)}
                  onDragEnd={() => setDraggedSessionId(null)}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* User Footer / DB Layer Indicator */}
      <div className="p-2.5 border-t border-neon-cyan/15 bg-muted/15 flex items-center justify-between text-xs flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-neon-cyan/30 to-neon-purple/30 border border-neon-cyan/40 flex items-center justify-center flex-shrink-0">
            <User className="w-3.5 h-3.5 text-neon-cyan" />
          </div>
          <div className="truncate">
            <div className="font-medium text-foreground text-[11px] leading-tight truncate">
              Priyaranjan Dash
            </div>
            <div className="flex items-center gap-1 text-[9px] text-muted-foreground/70 font-mono">
              <Database className="w-2.5 h-2.5 text-neon-green" />
              <span>Local Storage (DB-Ready)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Move to Folder Modal Popup */}
      {movingSession && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-150"
          onClick={() => setMovingSession(null)}
        >
          <div
            className="w-full max-w-[280px] bg-background/98 border border-neon-cyan/40 rounded-xl shadow-[0_0_25px_rgba(0,243,255,0.25)] p-3 text-xs flex flex-col gap-2.5 animate-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-1.5 border-b border-neon-cyan/20">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <FolderInput className="w-3.5 h-3.5 text-neon-cyan" />
                <span>Move to Folder</span>
              </div>
              <button
                onClick={() => setMovingSession(null)}
                className="text-muted-foreground hover:text-foreground p-0.5 rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-[11px] text-muted-foreground/80 truncate">
              Move <span className="text-foreground font-medium">"{movingSession.title}"</span> to:
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
              <button
                onClick={() => {
                  onMoveSession(movingSession.id, null);
                  setMovingSession(null);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${!movingSession.folderId
                    ? 'bg-neon-cyan/20 text-neon-cyan font-medium border border-neon-cyan/40'
                    : 'hover:bg-muted/30 text-muted-foreground hover:text-foreground'
                  }`}
              >
                <span>No Folder (Unfiled Chats)</span>
                {!movingSession.folderId && <Check className="w-3.5 h-3.5 text-neon-cyan" />}
              </button>

              {folders.map(folder => (
                <button
                  key={folder.id}
                  onClick={() => {
                    onMoveSession(movingSession.id, folder.id);
                    setMovingSession(null);
                    setExpandedFolderIds(prev => ({ ...prev, [folder.id]: true }));
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${movingSession.folderId === folder.id
                      ? 'bg-neon-cyan/20 text-neon-cyan font-medium border border-neon-cyan/40'
                      : 'hover:bg-muted/30 text-muted-foreground hover:text-foreground'
                    }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {renderFolderIcon(folder.icon, 'w-3.5 h-3.5 text-neon-cyan/80')}
                    <span className="truncate">{folder.name}</span>
                  </div>
                  {movingSession.folderId === folder.id && <Check className="w-3.5 h-3.5 text-neon-cyan" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Dragged Chat Badge (follows cursor during drag, allows mouse wheel freely) */}
      {pointerDragSession && (
        <div
          className="fixed pointer-events-none z-[9999] px-3 py-1.5 rounded-lg bg-background/95 border border-neon-cyan text-foreground text-xs shadow-[0_0_20px_rgba(0,243,255,0.4)] flex items-center gap-2 -translate-x-1/2 -translate-y-1/2 font-medium"
          style={{ left: dragCursorPos.x, top: dragCursorPos.y }}
        >
          <MessageSquare className="w-3.5 h-3.5 text-neon-cyan flex-shrink-0" />
          <span className="max-w-[200px] truncate">{pointerDragSession.title || 'Untitled Chat'}</span>
        </div>
      )}
    </div>
  );
};

// Sub-component: Individual Chat Item with Dropdown Menu & Drag Grip
interface ChatSessionItemProps {
  session: ChatSession;
  isActive: boolean;
  isDragging?: boolean;
  folders: ChatFolder[];
  isEditing: boolean;
  editingTitle: string;
  setEditingTitle: (v: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onStartRename: () => void;
  onSelect: () => void;
  onDelete: () => void;
  onMove: (targetFolderId: string | null) => void;
  onTogglePin: () => void;
  onOpenMoveModal?: () => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

const ChatSessionItem: React.FC<ChatSessionItemProps> = ({
  session,
  isActive,
  isDragging,
  folders,
  isEditing,
  editingTitle,
  setEditingTitle,
  onCommitRename,
  onCancelRename,
  onStartRename,
  onSelect,
  onDelete,
  onMove,
  onTogglePin,
  onOpenMoveModal,
  onPointerDown,
  onDragStart,
  onDragEnd,
}) => {
  return (
    <div
      draggable={false}
      onDragStart={e => e.preventDefault()}
      onPointerDown={e => {
        if (!isEditing && onPointerDown) {
          onPointerDown(e);
        }
      }}
      onClick={onSelect}
      className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${isDragging
          ? 'opacity-30 scale-[0.98] border border-dashed border-neon-cyan/50 bg-neon-cyan/5'
          : isActive
            ? 'bg-neon-cyan/15 text-neon-cyan border border-neon-cyan/35 shadow-[0_0_10px_rgba(0,243,255,0.12)] font-medium'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted/20 border border-transparent'
        }`}
      title="Click to view • Double-click title to rename • Drag to move folder"
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {/* Subtle Grip Handle on hover */}
        <span
          className="opacity-0 group-hover:opacity-60 hover:!opacity-100 text-muted-foreground transition-opacity cursor-grab active:cursor-grabbing flex-shrink-0"
          title="Drag to move folder"
        >
          <GripVertical className="w-3 h-3" />
        </span>

        <MessageSquare className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-neon-cyan' : 'opacity-60'}`} />

        {isEditing ? (
          <input
            type="text"
            value={editingTitle}
            autoFocus
            onClick={e => e.stopPropagation()}
            onChange={e => setEditingTitle(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') onCommitRename();
              if (e.key === 'Escape') onCancelRename();
            }}
            onBlur={onCommitRename}
            className="bg-muted/40 text-foreground px-1 py-0.5 rounded border border-neon-cyan/40 text-xs w-full focus:outline-none"
          />
        ) : (
          <span
            className="truncate select-none"
            onDoubleClick={e => {
              e.stopPropagation();
              onStartRename();
            }}
            title="Double-click to rename title"
          >
            {session.title || 'Untitled Chat'}
          </span>
        )}
      </div>

      <div
        className="flex items-center gap-1 flex-shrink-0 no-drag"
        onClick={e => e.stopPropagation()}
        onMouseDown={e => e.stopPropagation()}
        onPointerDown={e => e.stopPropagation()}
      >
        {/* Dropdown Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              draggable={false}
              onClick={e => e.stopPropagation()}
              className={`p-1 hover:text-neon-cyan rounded hover:bg-muted/30 transition-all cursor-pointer ${isActive
                  ? 'opacity-85 hover:opacity-100 text-neon-cyan'
                  : 'opacity-0 group-hover:opacity-100 text-muted-foreground'
                }`}
              title="Chat Options"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 bg-background/95 backdrop-blur-md border border-neon-cyan/30 shadow-2xl z-[100]">
            {/* Move to folder submenu */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger
                onClick={e => {
                  e.stopPropagation();
                  onOpenMoveModal?.();
                }}
                className="cursor-pointer gap-2 text-xs"
              >
                <FolderInput className="w-3.5 h-3.5 text-neon-cyan" />
                <span>Move to Folder...</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent sideOffset={4} className="w-48 bg-background/95 backdrop-blur-md border border-neon-cyan/30 shadow-2xl z-[110]">
                <DropdownMenuItem
                  onClick={e => {
                    e.stopPropagation();
                    onMove(null);
                  }}
                  className="cursor-pointer text-xs flex items-center justify-between"
                >
                  <span>No Folder (Unfiled)</span>
                  {!session.folderId && <Check className="w-3.5 h-3.5 text-neon-cyan" />}
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-neon-cyan/15" />
                {folders.map(f => (
                  <DropdownMenuItem
                    key={f.id}
                    onClick={e => {
                      e.stopPropagation();
                      onMove(f.id);
                    }}
                    className="cursor-pointer text-xs flex items-center justify-between"
                  >
                    <span className="truncate">{f.name}</span>
                    {session.folderId === f.id && <Check className="w-3.5 h-3.5 text-neon-cyan" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuItem
              onClick={onTogglePin}
              className="cursor-pointer gap-2 text-xs"
            >
              <Pin className="w-3.5 h-3.5" />
              <span>{session.isPinned ? 'Unpin Chat' : 'Pin to Top'}</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={onStartRename}
              className="cursor-pointer gap-2 text-xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Rename Chat</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="bg-neon-cyan/15" />

            <DropdownMenuItem
              onClick={onDelete}
              className="cursor-pointer gap-2 text-xs text-red-400 hover:text-red-300"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Chat</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default JarvisChatSidebar;
