"use client";

import { createContext, useContext } from "react";

type WorkflowRunContextValue = {
  running: boolean;
  run: () => void;
};

export const WorkflowRunContext = createContext<WorkflowRunContextValue>({
  running: false,
  run: () => {},
});

export function useWorkflowRun() {
  return useContext(WorkflowRunContext);
}
