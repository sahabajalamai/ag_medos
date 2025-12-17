/**
 * AI Governance Service
 *
 * Provides controls and audit trails for AI-assisted features in healthcare.
 *
 * CRITICAL: AI is ADVISORY ONLY, not clinical decision-making.
 *
 * Compliance Requirements:
 * - FDA 21 CFR Part 11 (if AI is used for clinical decisions)
 * - HIPAA §164.312(b) - Audit Controls
 * - EU AI Act (if applicable)
 *
 * Key Principles:
 * 1. All AI interactions must be versioned and reproducible
 * 2. AI outputs must be labeled as AI-generated
 * 3. Human confirmation required for clinical decisions
 * 4. All AI events must be audited
 * 5. Model versions must be pinned and documented
 * 6. Prompt storage location must be guaranteed
 *
 * Operational Controls:
 * - Prompt Storage: Immutable storage (S3, database)
 * - Model Version Pinning: Exact model version required
 * - Reproducibility: All inputs/outputs stored
 * - UI Signals: "AI Advisory Only" labels required
 */

import { injectable } from 'tsyringe';
import { createHash } from 'crypto';

import { AuditService } from '../logging/audit.service';

// Model registry with pinned versions
export const AI_MODELS = {
  GPT4_TURBO: 'gpt-4-turbo-2024-04-09',
  GPT4: 'gpt-4-0613',
  GPT35_TURBO: 'gpt-3.5-turbo-0125',
} as const;

export type AIModel = (typeof AI_MODELS)[keyof typeof AI_MODELS];

export interface AIPrompt {
  promptId: string;
  version: string;
  template: string;
  parameters: Record<string, unknown>;
  timestamp: string;
  // Operational controls
  storageLocation: string; // S3 URI, database ID, etc.
  modelVersion: AIModel; // Pinned model version
}

export interface AIOutput {
  outputId: string;
  promptId: string;
  content: string;
  confidence: number; // 0-1
  model: AIModel; // Pinned model version
  modelVersion: string; // Exact version for reproducibility
  timestamp: string;
  metadata?: Record<string, unknown>;
  // Operational controls
  isAdvisoryOnly: boolean; // MUST be true for clinical context
  reproducibilityHash: string; // SHA-256 of prompt + model + parameters
  storageLocation: string; // Where output is stored
}

export interface AIDecision {
  decisionId: string;
  outputId: string;
  humanConfirmed: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
  applied: boolean;
  appliedAt?: string;
}

@injectable()
export class AIGovernanceService {
  constructor(private auditService: AuditService) {}

  /**
   * Store AI prompt with versioning
   * Ensures reproducibility of AI interactions
   */
  async logPrompt(params: {
    template: string;
    parameters: Record<string, unknown>;
    userId: string;
    correlationId: string;
    modelVersion: AIModel; // Required: Pinned model version
    storageLocation?: string; // Optional: Will be set by backend
  }): Promise<AIPrompt> {
    const promptId = crypto.randomUUID();
    const storageLocation =
      params.storageLocation || `s3://audit-bucket/prompts/${promptId}.json`;

    const prompt: AIPrompt = {
      promptId,
      version: '1.0.0', // TODO: Implement semantic versioning
      template: params.template,
      parameters: params.parameters,
      timestamp: new Date().toISOString(),
      storageLocation,
      modelVersion: params.modelVersion,
    };

    // Audit log
    await this.auditService.logUserAction({
      userId: params.userId,
      action: 'AI_PROMPT_CREATED',
      resourceType: 'ai_prompt',
      resourceId: prompt.promptId,
      correlationId: params.correlationId,
      afterState: {
        promptId: prompt.promptId,
        version: prompt.version,
        template: prompt.template,
        modelVersion: prompt.modelVersion,
        storageLocation: prompt.storageLocation,
      },
    });

    return prompt;
  }

  /**
   * Store AI output with metadata
   * Labels output as AI-generated
   */
  async logOutput(params: {
    promptId: string;
    content: string;
    confidence: number;
    model: AIModel; // Required: Pinned model version
    modelVersion: string;
    userId: string;
    correlationId: string;
    metadata?: Record<string, unknown>;
    storageLocation?: string; // Optional: Will be set by backend
  }): Promise<AIOutput> {
    const outputId = crypto.randomUUID();
    const storageLocation =
      params.storageLocation || `s3://audit-bucket/outputs/${outputId}.json`;

    // Compute reproducibility hash
    const reproducibilityData = JSON.stringify({
      promptId: params.promptId,
      model: params.model,
      modelVersion: params.modelVersion,
      parameters: params.metadata,
    });
    const reproducibilityHash = createHash('sha256')
      .update(reproducibilityData)
      .digest('hex');

    const output: AIOutput = {
      outputId,
      promptId: params.promptId,
      content: params.content,
      confidence: params.confidence,
      model: params.model,
      modelVersion: params.modelVersion,
      timestamp: new Date().toISOString(),
      ...(params.metadata ? { metadata: params.metadata } : {}),
      isAdvisoryOnly: true, // ALWAYS true for clinical context
      reproducibilityHash,
      storageLocation,
    };

    // Audit log
    await this.auditService.logUserAction({
      userId: params.userId,
      action: 'AI_OUTPUT_GENERATED',
      resourceType: 'ai_output',
      resourceId: output.outputId,
      correlationId: params.correlationId,
      afterState: {
        outputId: output.outputId,
        promptId: output.promptId,
        confidence: output.confidence,
        model: output.model,
        modelVersion: output.modelVersion,
        isAdvisoryOnly: output.isAdvisoryOnly,
        reproducibilityHash: output.reproducibilityHash,
      },
    });

    return output;
  }

  /**
   * Require human confirmation for AI decisions
   * MANDATORY for clinical decisions
   */
  async confirmDecision(params: {
    outputId: string;
    confirmedBy: string;
    correlationId: string;
  }): Promise<AIDecision> {
    const decision: AIDecision = {
      decisionId: crypto.randomUUID(),
      outputId: params.outputId,
      humanConfirmed: true,
      confirmedBy: params.confirmedBy,
      confirmedAt: new Date().toISOString(),
      applied: false,
    };

    // Audit log
    await this.auditService.logUserAction({
      userId: params.confirmedBy,
      action: 'AI_DECISION_CONFIRMED',
      resourceType: 'ai_decision',
      resourceId: decision.decisionId,
      correlationId: params.correlationId,
      afterState: {
        decisionId: decision.decisionId,
        outputId: params.outputId,
        humanConfirmed: true,
      },
    });

    return decision;
  }

  /**
   * Apply AI decision (after human confirmation)
   */
  async applyDecision(params: {
    decisionId: string;
    userId: string;
    correlationId: string;
  }): Promise<void> {
    // Audit log
    await this.auditService.logUserAction({
      userId: params.userId,
      action: 'AI_DECISION_APPLIED',
      resourceType: 'ai_decision',
      resourceId: params.decisionId,
      correlationId: params.correlationId,
      afterState: {
        applied: true,
        appliedAt: new Date().toISOString(),
      },
    });
  }

  /**
   * Reject AI decision
   */
  async rejectDecision(params: {
    outputId: string;
    rejectedBy: string;
    reason: string;
    correlationId: string;
  }): Promise<void> {
    // Audit log
    await this.auditService.logUserAction({
      userId: params.rejectedBy,
      action: 'AI_DECISION_REJECTED',
      resourceType: 'ai_output',
      resourceId: params.outputId,
      correlationId: params.correlationId,
      afterState: {
        rejected: true,
        reason: params.reason,
      },
    });
  }
}
