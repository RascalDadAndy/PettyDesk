import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import AdmZip from 'adm-zip';
import type { PluginManifest } from './types';
import { validateManifest } from './manifest';
import { verifySignature } from './signature';

/**
 * Result of loading a plugin from a .dpk file.
 */
export interface LoadResult {
  manifest: PluginManifest;
  code: string;
  extractPath: string;
  verified: boolean;
}

/**
 * PluginLoader handles extracting .dpk (ZIP) files,
 * validating the manifest, and verifying signatures.
 */
export class PluginLoader {
  /**
   * Load a plugin from a .dpk file path.
   */
  static async load(dpkPath: string, verifySignatures = true): Promise<LoadResult> {
    if (!fs.existsSync(dpkPath)) {
      throw new Error(`Plugin file not found: ${dpkPath}`);
    }

    // Extract to temp directory
    const pluginName = path.basename(dpkPath, '.dpk');
    const extractPath = path.join(os.tmpdir(), 'desktop-pet-plugins', pluginName, `extract-${Date.now()}`);

    const zip = new AdmZip(dpkPath);
    zip.extractAllTo(extractPath, true);

    // Read and validate manifest
    const manifestPath = path.join(extractPath, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      throw new Error('manifest.json not found in plugin package');
    }

    let manifest: PluginManifest;
    try {
      const manifestRaw = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      manifest = validateManifest(manifestRaw);
    } catch (e: any) {
      throw new Error(`Invalid manifest: ${e.message}`);
    }

    // Read the main entry file
    const mainPath = path.join(extractPath, manifest.main);
    if (!fs.existsSync(mainPath)) {
      throw new Error(`Plugin main file not found: ${manifest.main}`);
    }
    const code = fs.readFileSync(mainPath, 'utf-8');

    // Verify signature if present and requested
    let verified = false;
    const signaturePath = path.join(extractPath, 'signature.json');
    if (verifySignatures && fs.existsSync(signaturePath)) {
      try {
        const signatureEnvelope = JSON.parse(fs.readFileSync(signaturePath, 'utf-8'));
        const manifestBytes = Buffer.from(JSON.stringify(manifest));
        verified = verifySignature(manifestBytes, signatureEnvelope.signature, signatureEnvelope.algorithm);
      } catch (e: any) {
        throw new Error(`Signature verification failed: ${e.message}`);
      }
    } else if (!verifySignatures) {
      verified = true; // Skip verification
    }

    return { manifest, code, extractPath, verified };
  }

  /**
   * Read just the manifest from a .dpk file without fully extracting.
   */
  static async readManifest(dpkPath: string): Promise<PluginManifest> {
    if (!fs.existsSync(dpkPath)) {
      throw new Error(`Plugin file not found: ${dpkPath}`);
    }

    const zip = new AdmZip(dpkPath);
    const manifestEntry = zip.getEntry('manifest.json');
    if (!manifestEntry) {
      throw new Error('manifest.json not found in plugin package');
    }

    const manifestRaw = JSON.parse(manifestEntry.getData().toString('utf-8'));
    return validateManifest(manifestRaw);
  }
}
