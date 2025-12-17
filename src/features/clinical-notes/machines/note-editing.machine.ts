import { createMachine, assign } from 'xstate';
import { AuditService } from '@/core/logging/audit.service';

export interface NoteContext {
  noteId: string;
  content: string;
  aiSuggestions: string[];
  errors: string[];
  userId: string;
}

export type NoteEvent =
  | { type: 'START_EDITING'; noteId: string; userId: string }
  | { type: 'UPDATE_CONTENT'; content: string }
  | { type: 'REQUEST_AI_SUGGESTIONS' }
  | { type: 'AI_SUGGESTIONS_RECEIVED'; data: string[] }
  | { type: 'AI_ERROR'; data: { message: string } }
  | { type: 'SUBMIT_FOR_REVIEW' }
  | { type: 'APPROVE' }
  | { type: 'REJECT'; reason: string }
  | { type: 'SIGN' };

export const noteEditingMachine = createMachine<NoteContext, NoteEvent>({
  id: 'noteEditing',
  initial: 'idle',
  context: {
    noteId: '',
    content: '',
    aiSuggestions: [],
    errors: [],
    userId: '',
  },
  states: {
    idle: {
      on: {
        START_EDITING: {
          target: 'editing',
          actions: assign({
            noteId: (_, event) => event.noteId,
            userId: (_, event) => event.userId,
          }),
        },
      },
    },
    editing: {
      on: {
        UPDATE_CONTENT: {
          actions: assign({
            content: (_, event) => event.content,
          }),
        },
        REQUEST_AI_SUGGESTIONS: 'requestingAI',
        SUBMIT_FOR_REVIEW: {
          target: 'pendingReview',
          actions: async (context) => {
            // Log state transition in audit trail
            const auditService = new AuditService();
            await auditService.logUserAction({
              userId: context.userId,
              action: 'SUBMIT_NOTE_FOR_REVIEW',
              resourceType: 'clinical_note',
              resourceId: context.noteId,
              correlationId: `note-${context.noteId}-${Date.now()}`,
              beforeState: { status: 'editing' },
              afterState: { status: 'pending_review' },
            });
          },
        },
      },
    },
    requestingAI: {
      invoke: {
        src: 'fetchAISuggestions',
        onDone: {
          target: 'editing',
          actions: assign({
            aiSuggestions: (_, event) => event.data,
          }),
        },
        onError: {
          target: 'editing',
          actions: assign({
            errors: (context, event) => [...context.errors, event.data.message],
          }),
        },
      },
    },
    pendingReview: {
      on: {
        APPROVE: 'approved',
        REJECT: {
          target: 'editing',
          actions: assign({
            errors: (context, event) => [...context.errors, event.reason],
          }),
        },
      },
    },
    approved: {
      on: {
        SIGN: 'signed',
      },
    },
    signed: {
      type: 'final',
    },
  },
});
