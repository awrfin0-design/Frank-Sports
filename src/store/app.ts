import { create } from 'zustand';

import { initialConversations, initialMatches } from '@/data/mock';
import type { Conversation, Match, Message } from '@/data/types';

/**
 * Client state for matches and messages. In production each mutation is an
 * optimistic update followed by a Supabase call, and Supabase Realtime pushes
 * changes from the other player back into this store, so web and mobile stay in
 * sync without polling.
 */
type AppState = {
  matches: Match[];
  conversations: Conversation[];
  toast: { id: number; title: string; body?: string } | null;
  requestMatch: (m: Omit<Match, 'id' | 'status'>) => Match;
  acceptMatch: (id: string) => void;
  declineMatch: (id: string) => void;
  sendMessage: (conversationId: string, text: string) => Message;
  receiveMessage: (conversationId: string, text: string) => void;
  markRead: (conversationId: string) => void;
  conversationFor: (playerId: string) => Conversation;
  showToast: (title: string, body?: string) => void;
  clearToast: () => void;
};

const now = () => {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

let seq = 100;
const uid = (p: string) => `${p}${++seq}`;

export const useApp = create<AppState>()((set, get) => ({
  matches: initialMatches,
  conversations: initialConversations,
  toast: null,

  requestMatch: (m) => {
    const match: Match = { ...m, id: uid('m'), status: 'sent' };
    set((s) => ({ matches: [match, ...s.matches] }));
    return match;
  },
  acceptMatch: (id) =>
    set((s) => ({
      matches: s.matches.map((m) => (m.id === id ? { ...m, status: 'confirmed' } : m)),
    })),
  declineMatch: (id) => set((s) => ({ matches: s.matches.filter((m) => m.id !== id) })),

  sendMessage: (conversationId, text) => {
    const msg: Message = { id: uid('msg'), from: 'me', text, at: now() };
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId ? { ...c, messages: [...c.messages, msg] } : c,
      ),
    }));
    return msg;
  },
  receiveMessage: (conversationId, text) => {
    const msg: Message = { id: uid('msg'), from: 'them', text, at: now() };
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId ? { ...c, messages: [...c.messages, msg] } : c,
      ),
    }));
  },
  markRead: (conversationId) =>
    set((s) => ({
      conversations: s.conversations.map((c) => (c.id === conversationId ? { ...c, unread: 0 } : c)),
    })),
  conversationFor: (playerId) => {
    const existing = get().conversations.find((c) => c.playerId === playerId);
    if (existing) return existing;
    const convo: Conversation = { id: uid('cv'), playerId, unread: 0, messages: [] };
    set((s) => ({ conversations: [convo, ...s.conversations] }));
    return convo;
  },

  showToast: (title, body) => set({ toast: { id: Date.now(), title, body } }),
  clearToast: () => set({ toast: null }),
}));
