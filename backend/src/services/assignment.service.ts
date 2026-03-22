import { AssignmentModel } from "../models/Assignment";

export const createAssignmentRecord = async (payload: Record<string, unknown>) => {
  return AssignmentModel.create(payload);
};

export const getAssignmentById = async (assignmentId: string) => {
  return AssignmentModel.findOne({ _id: assignmentId }).lean<Record<string, any> | null>();
};

export const listAssignments = async () => {
  return AssignmentModel.find()
    .sort({ updatedAt: -1 })
    .limit(12)
    .lean<Record<string, any>[]>();
};

export const appendSubmissionToAssignment = async (
  assignmentId: string,
  submission: Record<string, unknown>,
) => {
  return AssignmentModel.findByIdAndUpdate(
    assignmentId,
    {
      $push: {
        submissions: {
          $each: [submission],
          $slice: -20,
        },
      },
    },
    { new: true },
  );
};

export const updateAssignmentForRegeneration = async (
  assignmentId: string,
  message?: string,
) => {
  return AssignmentModel.findByIdAndUpdate(
    assignmentId,
    {
      status: "queued",
      errorMessage: message ?? null,
    },
    { new: true },
  );
};
