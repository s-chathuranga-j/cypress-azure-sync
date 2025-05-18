#!/usr/bin/env node

/**
 * Command-line interface for cypress-azure-sync
 */
import { syncCypressWithAzureTestPlans } from './index';
import { loadConfig, createSampleConfig } from './config';

// Parse command-line arguments
const args = process.argv.slice(2);
const command = args[0] || 'sync';
const configPath = args.find(arg => arg.startsWith('--config='))?.split('=')[1];

async function main() {
  try {
    switch (command) {
      case 'sync':
        console.log('Starting Cypress to Azure Test Plans sync...');
        // Load configuration from file or use default
        const config = loadConfig(configPath);
        await syncCypressWithAzureTestPlans(config);
        break;
      
      case 'init':
        console.log('Creating sample configuration file...');
        const outputPath = args.find(arg => arg.startsWith('--output='))?.split('=')[1] || 'cypress-azure-sync.config.js';
        createSampleConfig(outputPath);
        console.log(`Sample configuration file created at: ${outputPath}`);
        break;
      
      case 'help':
      default:
        console.log(`
Cypress Azure Sync CLI

Usage:
  npx cypress-azure-sync [command] [options]

Commands:
  sync                Sync Cypress tests with Azure Test Plans (default)
  init                Create a sample configuration file
  help                Show this help message

Options:
  --config=<path>     Path to configuration file
  --output=<path>     Path to output file (for init command)

Examples:
  npx cypress-azure-sync
  npx cypress-azure-sync sync --config=./my-config.js
  npx cypress-azure-sync init --output=./my-config.js
        `);
        break;
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// Run the CLI
main();