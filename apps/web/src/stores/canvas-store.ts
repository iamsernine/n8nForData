import { create } from "zustand";
import type { Edge, Node } from "@xyflow/react";

interface CanvasStore {
  workflowId: string | null;
  nodes: Node[];
  edges: Edge[];
  isDirty: boolean;
  selectedNodeId: string | null;
  setWorkflowId: (id: string) => void;
  setGraph: (nodes: Node[], edges: Edge[]) => void;
  setDirty: (dirty: boolean) => void;
  setSelectedNodeId: (id: string | null) => void;
}

export const useCanvasStore = create<CanvasStore>((set) => ({
  workflowId: null,
  nodes: [],
  edges: [],
  isDirty: false,
  selectedNodeId: null,
  setWorkflowId: (id) => set({ workflowId: id }),
  setGraph: (nodes, edges) => set({ nodes, edges, isDirty: true }),
  setDirty: (isDirty) => set({ isDirty }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
}));
