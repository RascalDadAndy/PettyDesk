import { z } from 'zod';
import type { PluginManifest } from './types';

const permissionSchema = z.enum([
  'notification',
  'timer',
  'network',
  'pet.state.read',
  'pet.state.write',
  'storage',
  'shell',
  'filesystem.read',
  'filesystem.write',
]);

const triggerSchema = z.object({
  event: z.string().min(1),
  handler: z.string().min(1),
  description: z.string().optional(),
});

export const manifestSchema = z.object({
  id: z.string().min(1).regex(
    /^[a-zA-Z][a-zA-Z0-9.-]*\.[a-zA-Z][a-zA-Z0-9.-]*\.[a-zA-Z][a-zA-Z0-9_-]+$/,
    'Plugin ID must follow reverse-domain format (e.g., com.example.my-plugin)'
  ),
  name: z.string().min(1).max(100),
  version: z.string().regex(
    /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/,
    'Version must follow semver (e.g., 1.0.0)'
  ),
  description: z.string().min(1).max(500),
  author: z.string().min(1).max(200),
  main: z.string().min(1),
  permissions: z.array(permissionSchema).default([]),
  minHostVersion: z.string().optional(),
  maxHostVersion: z.string().optional(),
  icon: z.string().optional(),
  homepage: z.string().url().optional(),
  repository: z.string().url().optional(),
  license: z.string().optional(),
  triggers: z.array(triggerSchema).optional(),
});

/**
 * Validate a manifest object against the schema.
 * Returns the validated manifest or throws with detailed errors.
 */
export function validateManifest(data: unknown): PluginManifest {
  const result = manifestSchema.safeParse(data);
  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Manifest validation failed:\n${errors}`);
  }
  return result.data as PluginManifest;
}

/**
 * Check if a manifest is valid without throwing.
 */
export function isValidManifest(data: unknown): data is PluginManifest {
  return manifestSchema.safeParse(data).success;
}
