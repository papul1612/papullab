// IndexedDB utility designed for future backend sync
// Data models include timestamps and IDs for easy serialization

const DB_NAME = 'papullab-db';
const DB_VERSION = 3;

export interface DBSchema {
  boards: CanvasBoardDB;
  nodes: CanvasNodeDB;
  projects: ProjectDB;
  captures: CaptureDB;
  experiments: ExperimentDB;
  links: CanvasLinkDB;
  objectives: ObjectiveDB;
  keyResults: KeyResultDB;
}

export interface CanvasLinkDB {
  id: string;
  fromNode: string;
  toNode: string;
  label: string;
  labelX: number;
  labelY: number;
  rotation: number;
  fontSize: number;
  createdAt: number;
  updatedAt: number;
}

export interface CanvasBoardDB {
  id: string;
  title: string;
  order: number;
  zoom: number;
  panX: number;
  panY: number;
  links: CanvasLinkDB[];
  createdAt: number;
  updatedAt: number;
}

export interface CanvasNodeDB {
  id: string;
  boardId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  content: string;
  type: 'idea' | 'problem' | 'insight' | 'thought' | 'sticky' | 'image' | 'text';
  color?: string;
  connections: string[];
  imageData?: Blob;      // Compressed image as Blob
  imageName?: string;    // Original file name
  imageType?: string;    // MIME type (e.g., 'image/jpeg')
  createdAt: number;
  updatedAt: number;
}

export interface ProjectDB {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'archived';
  phase: 'idea' | 'building' | 'testing' | 'blocked';
  linkedIdeas: string[];
  linkedExperiments: string[];
  goals?: Array<{ id: string; content: string; completed: boolean; createdAt: number }>;
  linkedBoardId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CaptureDB {
  id: string;
  content: string;
  type: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  isActionable?: boolean;
  actionableProbability?: number;
  confidence?: number;
  decisionSource?: 'jev' | 'heuristic_fallback';
}

export interface ExperimentDB {
  id: string;
  title: string;
  hypothesis: string;
  buildSummary: string;
  result: string;
  decision: string;
  status: 'active' | 'success' | 'failed' | 'paused';
  projectId: string;
  createdAt: number;
}

export interface ObjectiveDB {
  id: string;
  title: string;
  description: string;
  quarter: string;           // e.g. "Q2 2025"
  status: 'on-track' | 'at-risk' | 'off-track' | 'complete';
  createdAt: number;
  updatedAt: number;
}

export interface KeyResultDB {
  id: string;
  objectiveId: string;
  title: string;
  current: number;
  target: number;
  unit: string;              // e.g. "%", "users", "$", "MRR"
  createdAt: number;
  updatedAt: number;
}

type StoreName = keyof DBSchema;

// Image compression utility - compress image to max dimensions and quality
async function compressImage(file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.8): Promise<{ blob: Blob; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;

      // Calculate new dimensions while maintaining aspect ratio
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      // Draw scaled image
      ctx.drawImage(img, 0, 0, width, height);

      // Convert to Blob (JPEG for smaller size, or keep original format)
      const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, width, height });
          } else {
            reject(new Error('Failed to create blob'));
          }
        },
        mimeType,
        quality
      );
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

// Convert Blob to object URL for display
function blobToObjectURL(blob: Blob): string {
  return URL.createObjectURL(blob);
}

// Convert base64 to Blob (for migrating existing data)
function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteString = atob(base64.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeType });
}

// Convert Blob to base64 string for JSON serialization
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

class DB {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<IDBDatabase> | null = null;

  async init(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.openDB(DB_VERSION);
    this.initPromise.then(db => { this.db = db; });
    return this.initPromise;
  }

  private openDB(version: number): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Create all stores if they don't exist
        if (!db.objectStoreNames.contains('boards')) {
          const boardStore = db.createObjectStore('boards', { keyPath: 'id' });
          boardStore.createIndex('updatedAt', 'updatedAt');
        }

        if (!db.objectStoreNames.contains('nodes')) {
          const nodeStore = db.createObjectStore('nodes', { keyPath: 'id' });
          nodeStore.createIndex('boardId', 'boardId');
          nodeStore.createIndex('boardId_updatedAt', ['boardId', 'updatedAt']);
        }

        if (!db.objectStoreNames.contains('projects')) {
          const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
          projectStore.createIndex('status', 'status');
          projectStore.createIndex('updatedAt', 'updatedAt');
        }

        if (!db.objectStoreNames.contains('captures')) {
          const captureStore = db.createObjectStore('captures', { keyPath: 'id' });
          captureStore.createIndex('createdAt', 'createdAt');
        }

        if (!db.objectStoreNames.contains('experiments')) {
          const experimentStore = db.createObjectStore('experiments', { keyPath: 'id' });
          experimentStore.createIndex('status', 'status');
          experimentStore.createIndex('createdAt', 'createdAt');
          experimentStore.createIndex('projectId', 'projectId');
        }

        if (!db.objectStoreNames.contains('objectives')) {
          const objectiveStore = db.createObjectStore('objectives', { keyPath: 'id' });
          objectiveStore.createIndex('quarter', 'quarter');
          objectiveStore.createIndex('updatedAt', 'updatedAt');
        }

        if (!db.objectStoreNames.contains('keyResults')) {
          const krStore = db.createObjectStore('keyResults', { keyPath: 'id' });
          krStore.createIndex('objectiveId', 'objectiveId');
          krStore.createIndex('updatedAt', 'updatedAt');
        }
      };
    });
  }

  // Generic CRUD operations
  async getAll<T extends StoreName>(storeName: T): Promise<DBSchema[T][]> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async get<T extends StoreName>(storeName: T, id: string): Promise<DBSchema[T] | undefined> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async put<T extends StoreName>(storeName: T, data: DBSchema[T]): Promise<string> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.put(data);
      request.onsuccess = () => resolve(data.id);
      request.onerror = () => reject(request.error);
    });
  }

  async putMany<T extends StoreName>(storeName: T, items: DBSchema[T][]): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      items.forEach(item => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async delete<T extends StoreName>(storeName: T, id: string): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Bulk operations for canvas data
  async saveCanvasData(boards: CanvasBoardDB[], nodes: CanvasNodeDB[]): Promise<void> {
    const db = await this.init();
    
    // Get existing boards and nodes to determine what needs to be deleted
    const [existingBoards, existingNodes] = await Promise.all([
      this.getAll('boards'),
      this.getAll('nodes')
    ]);
    
    const newBoardIds = new Set(boards.map(b => b.id));
    const newNodeIds = new Set(nodes.map(n => n.id));
    
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['boards', 'nodes'], 'readwrite');
      
      // Put/upsert all boards
      const boardStore = tx.objectStore('boards');
      boards.forEach(board => boardStore.put(board));
      
      // Delete boards that are no longer in the list
      existingBoards
        .filter(b => !newBoardIds.has(b.id))
        .forEach(b => boardStore.delete(b.id));
      
      // Put/upsert all nodes
      const nodeStore = tx.objectStore('nodes');
      nodes.forEach(node => nodeStore.put(node));
      
      // Delete nodes that are no longer in the list
      existingNodes
        .filter(n => !newNodeIds.has(n.id))
        .forEach(n => nodeStore.delete(n.id));
      
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Image compression and storage
  async compressAndStoreImage(file: File): Promise<{ imageData: Blob; imageName: string; imageType: string; width: number; height: number }> {
    const compressed = await compressImage(file);
    return {
      imageData: compressed.blob,
      imageName: file.name,
      imageType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
      width: compressed.width,
      height: compressed.height,
    };
  }

  // Convert stored Blob to object URL for display
  getImageURL(blob: Blob | string | undefined): string | undefined {
    if (!blob) return undefined;
    if (typeof blob === 'string') {
      // Legacy base64 data - return as-is
      return blob;
    }
    return blobToObjectURL(blob);
  }

  // Migrate existing base64 images to Blobs
  async migrateImage(nodeId: string, base64Image: string): Promise<void> {
    const mimeType = base64Image.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
    const blob = base64ToBlob(base64Image, mimeType);
    const node = await this.get('nodes', nodeId);
    if (node) {
      await this.put('nodes', { ...node, imageData: blob, imageType: mimeType });
    }
  }

  async loadCanvasData(): Promise<{ boards: CanvasBoardDB[]; nodes: CanvasNodeDB[] }> {
    const boards = await this.getAll('boards');
    const nodes = await this.getAll('nodes');
    return { boards, nodes };
  }

  // Export all data as JSON (for backend sync)
  async exportAll(): Promise<{
    version: number;
    exportedAt: number;
    boards: CanvasBoardDB[];
    nodes: (Omit<CanvasNodeDB, 'imageData'> & { imageData?: string })[];
    projects: ProjectDB[];
    captures: CaptureDB[];
    experiments: ExperimentDB[];
    objectives: ObjectiveDB[];
    keyResults: KeyResultDB[];
  }> {
    const [boards, nodes, projects, captures, experiments, objectives, keyResults] = await Promise.all([
      this.getAll('boards'),
      this.getAll('nodes'),
      this.getAll('projects'),
      this.getAll('captures'),
      this.getAll('experiments'),
      this.getAll('objectives'),
      this.getAll('keyResults'),
    ]);

    // Convert Blob images to base64 for JSON serialization
    const nodesWithImages: (Omit<CanvasNodeDB, 'imageData'> & { imageData?: string })[] = await Promise.all(nodes.map(async (node) => {
      if (node.imageData && node.imageData instanceof Blob) {
        const base64 = await blobToBase64(node.imageData);
        return { ...node, imageData: base64 } as Omit<CanvasNodeDB, 'imageData'> & { imageData?: string };
      }
      return { ...node, imageData: undefined } as Omit<CanvasNodeDB, 'imageData'> & { imageData?: string };
    }));

    return {
      version: DB_VERSION,
      exportedAt: Date.now(),
      boards,
      nodes: nodesWithImages,
      projects,
      captures,
      experiments,
      objectives,
      keyResults,
    };
  }

  // Sync helper to extract mime type from data URL
  private getMimeType(dataUrl: string): string {
    const matches = dataUrl.match(/^data:([^;]+);base64,/);
    return matches ? matches[1] : 'image/jpeg';
  }

  // Import all data from JSON backup
  async importAll(data: {
    version?: number;
    exportedAt?: number;
    boards?: CanvasBoardDB[];
    nodes?: CanvasNodeDB[];
    projects?: ProjectDB[];
    captures?: CaptureDB[];
    experiments?: ExperimentDB[];
    objectives?: ObjectiveDB[];
    keyResults?: KeyResultDB[];
  }): Promise<{ imported: number; skipped: number }> {
    const db = await this.init();
    let imported = 0;
    let skipped = 0;

    // Process nodes to convert base64 images to Blobs
    const processedNodes: CanvasNodeDB[] = [];
    if (data.nodes) {
      for (const node of data.nodes) {
        if (node.imageData && typeof node.imageData === 'string' && (node.imageData as string).startsWith('data:')) {
          try {
            const mimeType = this.getMimeType(node.imageData);
            const blob = await base64ToBlob(node.imageData, mimeType);
            processedNodes.push({ ...node, imageData: blob, imageType: node.imageType || mimeType });
          } catch (err) {
            console.error('Failed to convert image for node:', node.id, err);
            processedNodes.push(node);
          }
        } else {
          processedNodes.push(node);
        }
      }
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        ['boards', 'nodes', 'projects', 'captures', 'experiments', 'objectives', 'keyResults'],
        'readwrite'
      );

      // Import boards
      if (data.boards) {
        const boardStore = tx.objectStore('boards');
        for (const board of data.boards) { boardStore.put(board); imported++; }
      }

      // Import nodes (with converted Blobs)
      if (processedNodes.length > 0) {
        const nodeStore = tx.objectStore('nodes');
        for (const node of processedNodes) { nodeStore.put(node); imported++; }
      }

      // Import projects
      if (data.projects) {
        const projectStore = tx.objectStore('projects');
        for (const project of data.projects) { projectStore.put(project); imported++; }
      }

      // Import captures
      if (data.captures) {
        const captureStore = tx.objectStore('captures');
        for (const capture of data.captures) { captureStore.put(capture); imported++; }
      }

      // Import experiments
      if (data.experiments) {
        const experimentStore = tx.objectStore('experiments');
        for (const experiment of data.experiments) { experimentStore.put(experiment); imported++; }
      }

      // Import objectives
      if (data.objectives) {
        const objStore = tx.objectStore('objectives');
        for (const obj of data.objectives) { objStore.put(obj); imported++; }
      }

      // Import key results
      if (data.keyResults) {
        const krStore = tx.objectStore('keyResults');
        for (const kr of data.keyResults) { krStore.put(kr); imported++; }
      }

      tx.oncomplete = () => resolve({ imported, skipped });
      tx.onerror = () => reject(tx.error);
    });
  }

  // Update link label in a board
  async updateBoardLink(boardId: string, linkId: string, updates: Partial<CanvasLinkDB>): Promise<void> {
    const board = await this.get('boards', boardId);
    if (!board) return;

    const links = board.links || [];
    const linkIndex = links.findIndex(l => l.id === linkId);
    
    if (linkIndex >= 0) {
      links[linkIndex] = { ...links[linkIndex], ...updates, updatedAt: Date.now() };
    }
    
    await this.put('boards', { ...board, links: links || [], updatedAt: Date.now() });
  }

  // Add a new link label to a board
  async addBoardLink(boardId: string, link: CanvasLinkDB): Promise<void> {
    const board = await this.get('boards', boardId);
    if (!board) return;

    const links = board.links || [];
    links.push(link);
    
    await this.put('boards', { ...board, links, updatedAt: Date.now() });
  }

  // Delete a link label from a board
  async deleteBoardLink(boardId: string, linkId: string): Promise<void> {
    const board = await this.get('boards', boardId);
    if (!board) return;

    const links = (board.links || []).filter(l => l.id !== linkId);
    
    await this.put('boards', { ...board, links, updatedAt: Date.now() });
  }
}

export const db = new DB();

// Helper to generate IDs
export function generateId(prefix: string = ''): string {
  return prefix + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
}
