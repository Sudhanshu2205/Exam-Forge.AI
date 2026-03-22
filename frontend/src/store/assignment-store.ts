"use client";

import { create } from "zustand";

import { AssignmentRecord, AssignmentStatus } from "@/lib/types";

interface AssignmentState {
  currentAssignmentId: string | null;
  currentStatus: AssignmentStatus | null;
  assignment: AssignmentRecord | null;
  setCurrentAssignmentId: (assignmentId: string) => void;
  setCurrentStatus: (status: AssignmentStatus) => void;
  setAssignment: (assignment: AssignmentRecord) => void;
}

export const useAssignmentStore = create<AssignmentState>((set) => ({
  currentAssignmentId: null,
  currentStatus: null,
  assignment: null,
  setCurrentAssignmentId: (assignmentId) =>
    set({ currentAssignmentId: assignmentId }),
  setCurrentStatus: (status) => set({ currentStatus: status }),
  setAssignment: (assignment) =>
    set({
      assignment,
      currentAssignmentId: assignment._id,
      currentStatus: assignment.status,
    }),
}));
