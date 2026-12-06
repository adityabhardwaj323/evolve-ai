import {
  ProviderType,
  ProviderMetadata,
  ProviderCredentialPublic,
  ModelDescriptor,
  Conversation,
  Message,
  UsageEvent,
  CompareResponse,
  Memory,
  KnowledgeEntity,
  KnowledgeRelation,
  FeedbackRecord,
  FeedbackType,
  Project,
} from '@evolve-ai/shared-types';

// Follow the host used to open the frontend so LAN clients reach the worker on
// the same machine. Production deployments should set VITE_API_URL explicitly.
const API_HOST = typeof window === 'undefined' ? 'localhost' : window.location.hostname;
const API_BASE = (() => {
  const configuredBase = (import.meta as any).env?.VITE_API_URL;
  if (!configuredBase) return `http://${API_HOST}:8787`;

  // Older local .env files pin this to localhost. On a LAN page, localhost
  // means the visitor's device, so carry that override to the frontend host.
  if ((import.meta as any).env?.DEV && typeof window !== 'undefined') {
    try {
      const url = new URL(configuredBase, window.location.origin);
      const isLoopback = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
      if (isLoopback(url.hostname) && !isLoopback(window.location.hostname)) {
        url.hostname = window.location.hostname;
      }
      return url.toString().replace(/\/$/, '');
    } catch {
      // Keep an invalid explicit value visible as a normal request failure.
    }
  }
  return configuredBase;
})();

export const HealthApi = {
  async isOnline(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE}/health`, { method: 'GET', credentials: 'omit' });
      return response.ok;
    } catch {
      return false;
    }
  },
};

export const AdminApi = {
  async getAccess(): Promise<boolean> {
    const res = await apiRequest<{ isAdmin: boolean }>('/admin/access');
    return res.success && Boolean(res.data?.isAdmin);
  },
  async getOverview(limit = 100) {
    return apiRequest<{
      totalUsers: number;
      activeUsersLast15Minutes: number;
      activeWindowMinutes: number;
      users: Array<{ id: string; email: string; name: string; created_at: string; last_seen_at: string | null; request_count: number; total_tokens: number }>;
      hasMore: boolean;
    }>(`/admin/overview?limit=${limit}`);
  },
  async getPlatformProviders() {
    return apiRequest<Array<{ id: string; provider_type: ProviderType; label: string; masked_key: string; default_model: string; is_active: number }>>('/admin/providers');
  },
  async savePlatformProvider(data: { providerType: ProviderType; label?: string; apiKey: string; defaultModel: string }) {
    return apiRequest('/admin/providers', { method: 'POST', body: JSON.stringify(data) });
  },
  async deletePlatformProvider(providerType: ProviderType) {
    return apiRequest(`/admin/providers/${providerType}`, { method: 'DELETE' });
  },
};

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: { code: string; message: string } }> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Retrieve token from sessionStorage if present for Authorization header
  const token = sessionStorage.getItem('evolve_token');
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include', // sends HttpOnly session cookies
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: json.error || { code: 'HTTP_ERROR', message: `Request failed with status ${res.status}` },
      };
    }
    return json;
  } catch (err: any) {
    return {
      success: false,
      error: { code: 'NETWORK_ERROR', message: err.message || 'Failed to reach API server' },
    };
  }
}

// Authentication API
export const AuthApi = {
  async register(data: { email: string; password: string; name?: string }) {
    const res = await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(data) });
    if (res.success && res.data?.token) {
      sessionStorage.setItem('evolve_token', res.data.token);
    }
    return res;
  },
  async login(data: { email: string; password: string }) {
    const res = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(data) });
    if (res.success && res.data?.token) {
      sessionStorage.setItem('evolve_token', res.data.token);
    }
    return res;
  },
  async logout() {
    const res = await apiRequest('/auth/logout', { method: 'POST' });
    sessionStorage.removeItem('evolve_token');
    return res;
  },
  async getMe() {
    return apiRequest<{ user: { id: string; email: string; name: string } }>('/auth/me');
  },
};

// Providers & BYOK API
export const ProvidersApi = {
  async getSupported(): Promise<ProviderMetadata[]> {
    const res = await apiRequest<ProviderMetadata[]>('/providers/supported');
    return res.data || [];
  },
  async getSupportedModels(providerId: ProviderType): Promise<ModelDescriptor[]> {
    const res = await apiRequest<ModelDescriptor[]>(`/providers/supported/${providerId}/models`);
    return res.data || [];
  },
  async getCredentials(): Promise<ProviderCredentialPublic[]> {
    const res = await apiRequest<Array<{
      id: string;
      provider_type: ProviderType;
      label: string;
      masked_key: string;
      default_model: string;
      is_active: number | boolean;
      created_at: string;
      updated_at: string;
    }>>('/providers/credentials');
    return (res.data || []).map((row) => ({
      id: row.id,
      providerType: row.provider_type,
      label: row.label,
      maskedKey: row.masked_key,
      defaultModel: row.default_model,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },
  async getPlatform(): Promise<Array<{ providerType: ProviderType; defaultModel: string }>> {
    const res = await apiRequest<Array<{ provider_type: ProviderType; default_model: string }>>('/providers/platform');
    return (res.data || []).map((row) => ({ providerType: row.provider_type, defaultModel: row.default_model }));
  },
  async connectCredential(data: {
    providerType: ProviderType;
    label?: string;
    apiKey: string;
    defaultModel: string;
    customEndpoint?: string;
    isDefault?: boolean;
  }) {
    return apiRequest('/providers/credentials', { method: 'POST', body: JSON.stringify(data) });
  },
  async testCredential(id: string) {
    return apiRequest(`/providers/credentials/${id}/test`, { method: 'POST' });
  },
  async smokeTestCredential(id: string, operations?: Array<'auth' | 'generation' | 'streaming'>) {
    return apiRequest(`/providers/credentials/${id}/smoke-test`, {
      method: 'POST',
      body: JSON.stringify({ operations }),
    });
  },
  async deleteCredential(id: string) {
    return apiRequest(`/providers/credentials/${id}`, { method: 'DELETE' });
  },
};

// Conversations & Messages API
export const ConversationsApi = {
  async list(accessMode: 'platform' | 'byok'): Promise<Conversation[]> {
    const res = await apiRequest<any[]>(`/conversations?accessMode=${accessMode}`);
    return (res.data || []).map(mapConversation);
  },
  async get(id: string): Promise<{ conversation: Conversation; messages: Message[] } | null> {
    const res = await apiRequest<{ conversation: any; messages: any[] }>(`/conversations/${id}`);
    if (!res.data) return null;
    return { conversation: mapConversation(res.data.conversation), messages: (res.data.messages || []).map(mapMessage) };
  },
  async create(data: { title?: string; providerType: ProviderType; model: string; projectId?: string | null; accessMode: 'platform' | 'byok' }): Promise<Conversation | null> {
    const res = await apiRequest<{ id: string; title: string }>('/conversations', { method: 'POST', body: JSON.stringify(data) });
    if (!res.data) return null;
    return { id: res.data.id, userId: '', projectId: data.projectId || null, title: res.data.title, providerType: data.providerType, model: data.model, accessMode: data.accessMode, isTemporary: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  },
  async delete(id: string) {
    return apiRequest(`/conversations/${id}`, { method: 'DELETE' });
  },
};

function mapConversation(row: any): Conversation {
  return {
    id: row.id,
    userId: row.userId ?? row.user_id,
    projectId: row.projectId ?? row.project_id ?? null,
    title: row.title,
    providerType: row.providerType ?? row.provider_type,
    model: row.model,
    accessMode: row.accessMode ?? row.access_mode ?? 'platform',
    isTemporary: Boolean(row.isTemporary ?? row.is_temporary),
    createdAt: row.createdAt ?? row.created_at,
    updatedAt: row.updatedAt ?? row.updated_at,
  };
}

function mapMessage(row: any): Message {
  return {
    id: row.id,
    conversationId: row.conversationId ?? row.conversation_id,
    userId: row.userId ?? row.user_id,
    role: row.role,
    content: row.content,
    model: row.model,
    providerType: row.providerType ?? row.provider_type,
    tokenCount: row.tokenCount ?? row.token_count,
    createdAt: row.createdAt ?? row.created_at,
  };
}

// Chat & Generation API
export const ChatApi = {
  async generate(data: {
    conversationId?: string;
    providerType: ProviderType;
    model: string;
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
    temperature?: number;
    maxTokens?: number;
  }) {
    return apiRequest('/chat/generate', { method: 'POST', body: JSON.stringify(data) });
  },

  async compare(data: {
    prompt: string;
    modelA: { providerType: ProviderType; model: string };
    modelB: { providerType: ProviderType; model: string };
  }): Promise<CompareResponse | null> {
    const res = await apiRequest<CompareResponse>('/chat/compare', { method: 'POST', body: JSON.stringify(data) });
    return res.data || null;
  },

  async stream(
    data: {
      conversationId?: string;
      providerType: ProviderType;
      model: string;
      accessMode?: 'platform' | 'byok';
      messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
      temperature?: number;
      maxTokens?: number;
    },
    onDelta: (chunk: string) => void,
    onComplete: (fullContent: string) => void,
    onError: (err: string) => void,
    signal?: AbortSignal
  ): Promise<boolean> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = sessionStorage.getItem('evolve_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let accumulated = '';
    try {
      const res = await fetch(`${API_BASE}/chat/stream`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(data),
        signal,
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        onError(json.error?.message || `HTTP ${res.status}`);
        return false;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        onError('Response body stream is not available');
        return false;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.substring(6).trim();
            if (dataStr === '[DONE]') {
              onComplete(accumulated);
              return true;
            }
            try {
              const event = JSON.parse(dataStr);
              if (event.type === 'content_delta' && event.content) {
                accumulated += event.content;
                onDelta(event.content);
              } else if (event.type === 'error') {
                onError(event.error || 'Stream error occurred');
                await reader.cancel();
                return false;
              }
            } catch {
              // ignore partial json
            }
          }
        }
      }
      onComplete(accumulated);
      return true;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        onComplete(accumulated);
        return true;
      } else {
        onError(err.message || 'Stream connection failed');
        return false;
      }
    }
  },
};

// Usage API
export const UsageApi = {
  async getStats() {
    return apiRequest<{
      summary: { totalRequests: number; totalPromptTokens: number; totalCompletionTokens: number; totalTokens: number };
      byProvider: Array<{ provider_type: ProviderType; requests: number; tokens: number }>;
      recentEvents: UsageEvent[];
    }>('/usage');
  },
};

// Memory Center API
export const MemoryApi = {
  async list(filters?: { status?: string; category?: string; projectId?: string; search?: string }): Promise<Memory[]> {
    let url = '/memory?';
    if (filters?.status) url += `status=${encodeURIComponent(filters.status)}&`;
    if (filters?.category) url += `category=${encodeURIComponent(filters.category)}&`;
    if (filters?.projectId !== undefined) url += `projectId=${encodeURIComponent(filters.projectId)}&`;
    if (filters?.search) url += `search=${encodeURIComponent(filters.search)}&`;

    const res = await apiRequest<Memory[]>(url);
    return res.data || [];
  },
  async getStats(): Promise<any> {
    const res = await apiRequest('/memory/stats');
    return res.data || {};
  },
  async create(data: { category: string; content: string; title?: string; projectId?: string; importance?: number }): Promise<any> {
    return apiRequest('/memory', { method: 'POST', body: JSON.stringify(data) });
  },
  async approve(id: string): Promise<any> {
    return apiRequest(`/memory/${id}/approve`, { method: 'POST' });
  },
  async reject(id: string): Promise<any> {
    return apiRequest(`/memory/${id}/reject`, { method: 'POST' });
  },
  async archive(id: string): Promise<any> {
    return apiRequest(`/memory/${id}/archive`, { method: 'POST' });
  },
  async restore(id: string): Promise<any> {
    return apiRequest(`/memory/${id}/restore`, { method: 'POST' });
  },
  async pin(id: string): Promise<any> {
    return apiRequest(`/memory/${id}/pin`, { method: 'POST' });
  },
  async delete(id: string): Promise<any> {
    return apiRequest(`/memory/${id}`, { method: 'DELETE' });
  },
  async deleteAll(): Promise<any> {
    return apiRequest('/memory/all', { method: 'DELETE' });
  },
  async export(): Promise<any> {
    const res = await apiRequest('/memory/export');
    return res.data;
  },
  async extract(conversationId: string, messages: any[], providerType?: string): Promise<any> {
    const res = await apiRequest('/memory/extract', {
      method: 'POST',
      body: JSON.stringify({ conversationId, messages, providerType }),
    });
    return res.data;
  },
};

// Knowledge Graph API
export const GraphApi = {
  async getGraph(projectId?: string): Promise<{ entities: KnowledgeEntity[]; relations: KnowledgeRelation[] }> {
    const url = projectId ? `/knowledge-graph?projectId=${encodeURIComponent(projectId)}` : '/knowledge-graph';
    const res = await apiRequest<{ entities: KnowledgeEntity[]; relations: KnowledgeRelation[] }>(url);
    if (!res.success || !res.data) throw new Error(res.error?.message || 'Could not load knowledge graph.');
    return res.data;
  },
  async createEntity(data: { name: string; entityType: string; description?: string; projectId?: string }) {
    return apiRequest('/knowledge-graph/entities', { method: 'POST', body: JSON.stringify(data) });
  },
  async createRelation(data: { sourceEntityId: string; targetEntityId: string; relationType: string }) {
    return apiRequest('/knowledge-graph/relations', { method: 'POST', body: JSON.stringify(data) });
  },
  async deleteEntity(id: string) {
    return apiRequest(`/knowledge-graph/entities/${id}`, { method: 'DELETE' });
  },
};

// Feedback API
export const FeedbackApi = {
  async list(): Promise<FeedbackRecord[]> {
    const res = await apiRequest<FeedbackRecord[]>('/feedback');
    return res.data || [];
  },
  async submit(data: {
    messageId: string;
    conversationId?: string;
    providerType?: ProviderType;
    model?: string;
    rating: number;
    feedbackType: FeedbackType;
    correctionText?: string;
    memoryIds?: string[];
  }) {
    return apiRequest('/feedback', { method: 'POST', body: JSON.stringify(data) });
  },
};

// Project workspaces API
export const ProjectsApi = {
  async list(): Promise<Project[]> {
    const res = await apiRequest<Array<Project | {
      id: string; user_id: string; name: string; description?: string | null;
      goals?: string | null; tech_stack?: string | null; created_at: string; updated_at: string;
    }>>('/projects');
    if (!res.success) throw new Error(res.error?.message || 'Could not load projects.');
    return (res.data || []).map((project) => ({
      id: project.id,
      userId: 'userId' in project ? project.userId : project.user_id,
      name: project.name,
      description: project.description || undefined,
      goals: project.goals || undefined,
      techStack: 'techStack' in project ? project.techStack : ('tech_stack' in project ? project.tech_stack || undefined : undefined),
      createdAt: 'createdAt' in project ? project.createdAt : project.created_at,
      updatedAt: 'updatedAt' in project ? project.updatedAt : project.updated_at,
    }));
  },
  async create(data: { name: string; description?: string; goals?: string; techStack?: string }) {
    return apiRequest('/projects', { method: 'POST', body: JSON.stringify(data) });
  },
  async update(id: string, data: { name?: string; description?: string; goals?: string; techStack?: string }) {
    return apiRequest(`/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(data) });
  },
  async delete(id: string) {
    return apiRequest(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export const PreferencesApi = {
  async get(): Promise<{ autoMemoryExtract: boolean; memoryInjectionEnabled: boolean }> {
    const res = await apiRequest<{ autoMemoryExtract: boolean; memoryInjectionEnabled: boolean }>('/preferences');
    if (!res.success || !res.data) throw new Error(res.error?.message || 'Could not load privacy settings.');
    return res.data;
  },
  async update(data: Partial<{ autoMemoryExtract: boolean; memoryInjectionEnabled: boolean }>) {
    return apiRequest('/preferences', { method: 'PATCH', body: JSON.stringify(data) });
  },
};
