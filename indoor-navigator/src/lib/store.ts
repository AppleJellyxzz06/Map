import { create } from "zustand";

interface NavigatorState { floorId: string | null; startNodeId: string | null; goalNodeId: string | null; setFloor: (id: string) => void; setStart: (id: string | null) => void; setGoal: (id: string | null) => void; }
export const useNavigatorStore = create<NavigatorState>((set) => ({ floorId: null, startNodeId: null, goalNodeId: null, setFloor: (floorId) => set({ floorId }), setStart: (startNodeId) => set({ startNodeId }), setGoal: (goalNodeId) => set({ goalNodeId }) }));
