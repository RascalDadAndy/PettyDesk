const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { execSync } = require('child_process');

/**
 * Pack a plugin directory into a .dpk (ZIP) file.
 * Optionally signs the package after packing.
 */
async function pack(pluginDir, outputPath, shouldSign) {
  const dir = path.resolve(pluginDir);

  // Validate manifest exists
  const manifestPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.error('Error: manifest.json not found in plugin directory');
    process.exit(1);
  }

  // Read manifest to get plugin ID and version
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  } catch (e) {
    console.error('Error: Invalid manifest.json -', e.message);
    process.exit(1);
  }

  // Determine output path
  if (!outputPath) {
    const safeName = manifest.id.replace(/[^a-zA-Z0-9._-]/g, '_');
    outputPath = path.join(dir, `${safeName}-${manifest.version}.dpk`);
  }

  // Create ZIP archive
  const zip = new AdmZip();

  // Always include these files
  const requiredFiles = ['manifest.json', manifest.main || 'index.js'];

  for (const file of requiredFiles) {
    const filePath = path.join(dir, file);
    if (!fs.existsSync(filePath)) {
      console.error(`Error: Required file not found: ${file}`);
      process.exit(1);
    }
    zip.addLocalFile(filePath);
  }

  // Include signature.json if it exists
  const signaturePath = path.join(dir, 'signature.json');
  if (fs.existsSync(signaturePath)) {
    zip.addLocalFile(signaturePath);
    console.log('📝 Included signature.json in package');
  }

  // Include README.md if it exists
  const readmePath = path.join(dir, 'README.md');
  if (fs.existsSync(readmePath)) {
    zip.addLocalFile(readmePath);
  }

  // Write .dpk file
  zip.writeZip(outputPath);

  console.log(`✅ Plugin packaged: ${outputPath}`);
  console.log(`   Plugin: ${manifest.name} v${manifest.version}`);
  console.log(`   Size: ${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB`);

  // Sign if requested
  if (shouldSign) {
    console.log('');
    const sign = require('./sign');
    await sign(dir);
  }

  return outputPath;
}

module.exports = pack;
