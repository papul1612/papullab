import { BACKEND_URL } from './ai';
import { categorizeThought, type MindEntry } from './mockData';

export interface CaptureDecisionResult {
  category: MindEntry['category'];
  confidence: number;
  is_actionable: boolean;
  actionable_probability: number;
  source: 'jev' | 'heuristic_fallback';
  status: string;
}

/**
 * Evaluates a captured thought using TypeSafe JEV via the backend (or direct OpenRouter fallback).
 * Only sends 2 questions:
 *   1. Category (choice: idea, problem, observation, insight, thought)
 *   2. Actionability (noul: true/false probability)
 * Avoids any unnecessary token overhead and returns sub-300ms discriminative decisions.
 */
export async function evaluateCaptureWithJev(text: string): Promise<CaptureDecisionResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      category: 'thought',
      confidence: 1.0,
      is_actionable: false,
      actionable_probability: 0.0,
      source: 'heuristic_fallback',
      status: 'success',
    };
  }

  // 1. Try Python FastAPI backend endpoint
  try {
    const res = await fetch(`${BACKEND_URL}/api/decisions/capture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed }),
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        category: (data.category as MindEntry['category']) || 'thought',
        confidence: typeof data.confidence === 'number' ? data.confidence : 0.8,
        is_actionable: !!data.is_actionable,
        actionable_probability: typeof data.actionable_probability === 'number' ? data.actionable_probability : (data.is_actionable ? 0.8 : 0.2),
        source: data.source || 'jev',
        status: data.status || 'success',
      };
    }
  } catch {
    // Backend offline or unreachable — silently proceed to browser fallback
  }

  // 2. Direct browser OpenRouter fallback if API key is stored in localStorage
  try {
    const openrouterKey = localStorage.getItem('openrouter_api_key') || '';
    if (openrouterKey) {
      const jevPayload = {
        model: 'typesafe/jev-1.14',
        state: { text: trimmed },
        questions: {
          category: {
            type: 'choice',
            instructions: 'Select the category for this entry in an innovation lab.',
            criteria: {
              idea: 'A creative concept, product feature, or novel solution.',
              problem: 'A bug, friction point, user struggle, or technical limitation.',
              observation: 'An empirical finding, user data point, or real-world behavior.',
              insight: 'A deeper realization, conceptual synthesis, or strategic understanding.',
              thought: 'A general reflection, musing, or personal note.',
            },
          },
          is_actionable: {
            type: 'noul',
            instructions: 'Is this entry actionable for product engineering, design, or experimentation?',
            criteria: {
              true: 'Describes a concrete action, problem to solve, feature to build, or hypothesis to test.',
              false: 'Passive reflection, idle thought, or observation without immediate actionability.',
            },
          },
        },
      };

      const res = await fetch('https://openrouter.ai/api/alpha/decisions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openrouterKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(jevPayload),
        signal: AbortSignal.timeout(4000),
      });

      if (res.ok) {
        const data = await res.json();
        const answers = data?.answers || {};
        const chosenCat = answers?.category?.choice || 'thought';
        const confidence = answers?.category?.confidence || 0.7;
        const noulProb = answers?.is_actionable?.noul || 0.0;

        return {
          category: (['idea', 'problem', 'observation', 'insight', 'thought'].includes(chosenCat)
            ? chosenCat
            : 'thought') as MindEntry['category'],
          confidence,
          is_actionable: noulProb >= 0.5,
          actionable_probability: noulProb,
          source: 'jev',
          status: 'success',
        };
      }
    }
  } catch {
    // Direct call failed — proceed to heuristic
  }

  // 3. Deterministic Local Heuristic Fallback (Zero Downtime)
  const localCat = categorizeThought(trimmed);
  const isAct = localCat === 'idea' || localCat === 'problem';
  return {
    category: localCat,
    confidence: 0.5,
    is_actionable: isAct,
    actionable_probability: isAct ? 0.75 : 0.15,
    source: 'heuristic_fallback',
    status: 'success',
  };
}
