// src/store/previewRefreshStore.ts
import { create } from 'zustand';



export const usePreviewRefresh = create((set) => ({
  refreshKey: 0,
  triggerRefresh: () => set((state) => ({ refreshKey: state.refreshKey + 1 })),
}));