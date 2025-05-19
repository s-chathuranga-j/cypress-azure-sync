import { AzureSyncConfig } from './plugin';
/**
 * Load configuration from file
 * @param configPath - Path to configuration file
 * @returns Configuration object
 */
export declare function loadConfig(configPath?: string): AzureSyncConfig;
/**
 * Create a sample configuration file
 * @param outputPath - Path to output file
 */
export declare function createSampleConfig(outputPath?: string): void;
declare const _default: {
    loadConfig: typeof loadConfig;
    createSampleConfig: typeof createSampleConfig;
};
export default _default;
