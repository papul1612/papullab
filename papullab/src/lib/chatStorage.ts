// Database-Ready Chat Storage Abstraction Layer
// Currently implemented with LocalStorage with full backward-compatibility for existing sessions.
// Designed with a clean Repository Interface to allow instant migration to IndexedDB / Supabase / Backend API later.

export interface ChatFolder {
  id: string;
  name: string;
  icon?: string; // 'folder' | 'briefcase' | 'graduation-cap' | 'heart' | 'code' | 'sparkles' | 'target'
  color?: string;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  isError?: boolean;
  images?: string[]; // Multimodal Base64 data URLs
  routing?: {
    source?: string;
    templates?: string[];
    jev_invoked?: boolean;
  };
  toolEvent?: {
    query?: string;
    tool?: string;
    [key: string]: any;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  folderId?: string | null; // null = unfiled / in recent Chats list; string = in specific folder
  isPinned?: boolean;
  createdAt: number;
  updatedAt: number;
  messages: UIMessage[];
  model?: string;
}

export interface IChatStorageProvider {
  getFolders(): ChatFolder[];
  saveFolders(folders: ChatFolder[]): void;
  createFolder(name: string, icon?: string, color?: string): ChatFolder;
  updateFolder(id: string, updates: Partial<ChatFolder>): ChatFolder;
  deleteFolder(id: string, deleteChats?: boolean): void;

  getSessions(): ChatSession[];
  saveSessions(sessions: ChatSession[]): void;
  createSession(title?: string, folderId?: string | null): ChatSession;
  updateSession(id: string, updates: Partial<ChatSession>): ChatSession;
  deleteSession(id: string): void;
  moveSession(sessionId: string, targetFolderId: string | null): void;
}

const STORAGE_KEYS = {
  FOLDERS: 'jarvis-chat-folders-v1',
  SESSIONS: 'jarvis-chat-sessions-v1',
  ACTIVE_SESSION: 'jarvis-active-session-id',
};

class LocalChatStorageProvider implements IChatStorageProvider {
  // Folders operations
  getFolders(): ChatFolder[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FOLDERS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        }
      }
    } catch (e) {
      console.error('[ChatStorage] Failed to read folders:', e);
    }
    // Default starter folders inspired by typical developer & personal workspaces
    const initialFolders: ChatFolder[] = [
      {
        id: 'folder-projects',
        name: 'Projects',
        icon: 'folder',
        order: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
    this.saveFolders(initialFolders);
    return initialFolders;
  }

  saveFolders(folders: ChatFolder[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
    } catch (e) {
      console.error('[ChatStorage] Failed to save folders:', e);
    }
  }

  createFolder(name: string, icon: string = 'folder', color?: string): ChatFolder {
    const folders = this.getFolders();
    const newFolder: ChatFolder = {
      id: 'folder-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      name: name.trim() || 'New Folder',
      icon,
      color,
      order: folders.length + 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    folders.push(newFolder);
    this.saveFolders(folders);
    return newFolder;
  }

  updateFolder(id: string, updates: Partial<ChatFolder>): ChatFolder {
    const folders = this.getFolders();
    const index = folders.findIndex(f => f.id === id);
    if (index === -1) throw new Error(`Folder with ID ${id} not found`);

    const updated = {
      ...folders[index],
      ...updates,
      updatedAt: Date.now(),
    };
    folders[index] = updated;
    this.saveFolders(folders);
    return updated;
  }

  deleteFolder(id: string, deleteChats: boolean = false): void {
    const folders = this.getFolders().filter(f => f.id !== id);
    this.saveFolders(folders);

    if (deleteChats) {
      const sessions = this.getSessions().filter(s => s.folderId !== id);
      this.saveSessions(sessions);
    } else {
      // Unlink chats: move them to unfiled
      const sessions = this.getSessions().map(s => {
        if (s.folderId === id) {
          return { ...s, folderId: null, updatedAt: Date.now() };
        }
        return s;
      });
      this.saveSessions(sessions);
    }
  }

  // Sessions operations
  getSessions(): ChatSession[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Backward compatibility: ensure folderId and timestamps exist
          return parsed.map((s: any) => ({
            id: s.id || 'session-' + Date.now(),
            title: s.title || 'Untitled Mission',
            folderId: s.folderId ?? null,
            isPinned: Boolean(s.isPinned),
            createdAt: s.createdAt || Date.now(),
            updatedAt: s.updatedAt || Date.now(),
            messages: Array.isArray(s.messages) ? s.messages : [],
            model: s.model,
          }));
        }
      }
    } catch (e) {
      console.error('[ChatStorage] Failed to read sessions:', e);
    }

    // Default session fallback
    const defaultSession: ChatSession = {
      id: 'session-default',
      title: 'Current Mission',
      folderId: null,
      isPinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    this.saveSessions([defaultSession]);
    return [defaultSession];
  }

  saveSessions(sessions: ChatSession[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    } catch (e) {
      console.error('[ChatStorage] Failed to save sessions:', e);
    }
  }

  createSession(title: string = 'New Chat', folderId: string | null = null): ChatSession {
    const sessions = this.getSessions();
    const newSession: ChatSession = {
      id: 'session-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      title: title.trim() || 'New Chat',
      folderId: folderId ?? null,
      isPinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    // Prepend new session to top of recents
    sessions.unshift(newSession);
    this.saveSessions(sessions);
    return newSession;
  }

  updateSession(id: string, updates: Partial<ChatSession>): ChatSession {
    const sessions = this.getSessions();
    const index = sessions.findIndex(s => s.id === id);
    if (index === -1) throw new Error(`Session with ID ${id} not found`);

    const updated = {
      ...sessions[index],
      ...updates,
      updatedAt: Date.now(),
    };
    sessions[index] = updated;
    this.saveSessions(sessions);
    return updated;
  }

  deleteSession(id: string): void {
    const sessions = this.getSessions().filter(s => s.id !== id);
    this.saveSessions(sessions);
  }

  moveSession(sessionId: string, targetFolderId: string | null): void {
    this.updateSession(sessionId, { folderId: targetFolderId });
  }
}

// Export singleton instance.
// When switching to DB / API, you can replace this with IndexedDBChatStorageProvider or ApiChatStorageProvider
export const chatStorage: IChatStorageProvider = new LocalChatStorageProvider();

