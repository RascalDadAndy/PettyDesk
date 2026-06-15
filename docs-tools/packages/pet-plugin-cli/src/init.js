const fs = require('fs');
const path = require('path');

/**
 * Sanitize plugin name to prevent duplicate 'com.example.' prefix.
 * Also converts to a valid plugin ID format.
 */
function sanitizePluginName(name) {
  // Remove any existing reverse-domain prefix (com.*, org.*, io.*, etc.)
  let cleaned = name.replace(/^([a-z]{2,}\.)+/, '');

  // Convert to lowercase, replace spaces/special chars with hyphens
  cleaned = cleaned
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  // Ensure it doesn't start with a digit
  if (/^\d/.test(cleaned)) {
    cleaned = 'plugin-' + cleaned;
  }

  return cleaned;
}

/**
 * Generate a new plugin project from the basic template.
 */
async function init(name, targetDir) {
  const sanitized = sanitizePluginName(name);
  const pluginId = `com.example.${sanitized}`;
  const pluginDir = path.resolve(targetDir, sanitized);

  // Check if directory already exists
  if (fs.existsSync(pluginDir)) {
    console.error(`Error: Directory already exists: ${pluginDir}`);
    process.exit(1);
  }

  // Create directory
  fs.mkdirSync(pluginDir, { recursive: true });

  // Copy template files
  const templateDir = path.resolve(__dirname, '..', 'templates', 'basic');

  const files = ['manifest.json', 'index.js', 'README.md'];
  for (const file of files) {
    const templatePath = path.join(templateDir, file);
    const targetPath = path.join(pluginDir, file);

    let content = fs.readFileSync(templatePath, 'utf-8');
    // Replace template variables
    content = content.replace(/\{\{plugin_id\}\}/g, pluginId);
    content = content.replace(/\{\{plugin_name\}\}/g, sanitized);
    content = content.replace(/\{\{plugin_name_display\}\}/g, 
      sanitized.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));

    fs.writeFileSync(targetPath, content);
  }

  console.log(`✅ Plugin project created at: ${pluginDir}`);
  console.log(`   Plugin ID: ${pluginId}`);
  console.log('');
  console.log('Next steps:');
  console.log(`  cd ${sanitized}`);
  console.log('  # Edit manifest.json and index.js');
  console.log('  pet-plugin pack');
}

module.exports = init;
