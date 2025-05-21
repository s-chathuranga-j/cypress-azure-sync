import { loadConfig } from './config';
import * as fs from 'fs';
import * as path from 'path';

// Mock fs module
jest.mock('fs');
const mockedFs = fs as jest.Mocked<typeof fs>;

// Mock path module specifically for path.join to control config file path
jest.mock('path');
const mockedPath = path as jest.Mocked<typeof path>;

// Store original process.env
const originalEnv = process.env;

describe('loadConfig', () => {
  const defaultConfigFilePath = '/app/cypress-azure-sync.config.js';
  const defaultMappingPath = '/app/test-mapping';

  beforeEach(() => {
    // Reset mocks and environment variables for each test
    mockedFs.existsSync.mockReset();
    // @ts-ignore: Suppressing Jest's requireActual typing issue
    jest.requireActual('fs').readFileSync = jest.fn(); // if we need to mock readFileSync later

    // Reset process.env to a copy of the original
    process.env = { ...originalEnv };

    // Mock path.join to return a predictable config file path
    mockedPath.join.mockImplementation((...paths: string[]) => {
      if (paths.length === 2 && paths[1] === 'cypress-azure-sync.config.js') {
        return defaultConfigFilePath; // Default config file path
      }
      if (paths.length === 2 && paths[1] === 'test-mapping') {
        return defaultMappingPath; // Default mapping path
      }
      // For any other path.join operations, use the actual implementation
      return jest.requireActual('path').join(...paths);
    });
    // Mock process.cwd for consistent base path
    process.cwd = jest.fn(() => '/app');
  });

  afterEach(() => {
    // Restore original process.env
    process.env = originalEnv;
    jest.resetModules(); // Important to clear require cache for user config
  });

  it('should return default config if no user config file exists', () => {
    mockedFs.existsSync.mockReturnValue(false);
    const config = loadConfig();

    expect(config.azure.organization).toBe(''); // Default from process.env or empty
    expect(config.cypress?.specPattern).toBe('cypress/e2e/**/*.{js,jsx,ts,tsx}');
    expect(config.cypress?.testCaseTitleFormats).toEqual([/^(\d+):\s*(.+)$/.toString()]);
    expect(mockedFs.existsSync).toHaveBeenCalledWith(defaultConfigFilePath);
  });

  it('should load user config and merge with defaults', () => {
    mockedFs.existsSync.mockReturnValue(true);
    const userConfig = {
      azure: { organization: 'UserOrg', project: 'UserProject' },
      cypress: { specPattern: 'custom/specs/**' },
    };
    // Mock require for the specific config file path
    jest.doMock(defaultConfigFilePath, () => userConfig, { virtual: true });

    const config = loadConfig(); // Uses default path due to mocked path.join

    expect(config.azure.organization).toBe('UserOrg');
    expect(config.azure.project).toBe('UserProject');
    expect(config.azure.token).toBe(''); // Default
    expect(config.cypress?.specPattern).toBe('custom/specs/**');
    // Since userConfig.cypress exists but doesn't contain testCaseTitleFormats,
    // testCaseTitleFormats from defaultConfig.cypress should persist due to object spread.
    expect(config.cypress?.testCaseTitleFormats).toEqual([/^(\d+):\s*(.+)$/.toString()]);
    jest.dontMock(defaultConfigFilePath); // Clean up mock
  });

  it('should load user-provided testCaseTitleFormats', () => {
    mockedFs.existsSync.mockReturnValue(true);
    const userFormats = ["/^TEST-(\\d+) (.*)$/", "/^#(\\d+): (.*)$/"];
    const userConfig = {
      cypress: { testCaseTitleFormats: userFormats },
    };
    jest.doMock(defaultConfigFilePath, () => userConfig, { virtual: true });

    const config = loadConfig();

    expect(config.cypress?.testCaseTitleFormats).toEqual(userFormats);
    // Check if specPattern (not provided by user) still comes from default
    expect(config.cypress?.specPattern).toBe('cypress/e2e/**/*.{js,jsx,ts,tsx}');
    jest.dontMock(defaultConfigFilePath);
  });

  it('should load empty user-provided testCaseTitleFormats', () => {
    mockedFs.existsSync.mockReturnValue(true);
    const userConfig = {
      cypress: { testCaseTitleFormats: [] },
    };
    jest.doMock(defaultConfigFilePath, () => userConfig, { virtual: true });

    const config = loadConfig();

    expect(config.cypress?.testCaseTitleFormats).toEqual([]);
    jest.dontMock(defaultConfigFilePath);
  });

  it('should use default testCaseTitleFormats if user config has cypress section but not testCaseTitleFormats', () => {
    mockedFs.existsSync.mockReturnValue(true);
    const userConfig = {
      cypress: { specPattern: 'my/specs/*.ts' }, // No testCaseTitleFormats
    };
    jest.doMock(defaultConfigFilePath, () => userConfig, { virtual: true });
    
    const config = loadConfig();

    // Behavior: userConfig.cypress properties overwrite defaultConfig.cypress properties.
    // If testCaseTitleFormats is not in userConfig.cypress, the default one persists.
    expect(config.cypress?.testCaseTitleFormats).toEqual([/^(\d+):\s*(.+)$/.toString()]);
    expect(config.cypress?.specPattern).toBe('my/specs/*.ts');
    jest.dontMock(defaultConfigFilePath);
  });
  
  it('should use default cypress config (including testCaseTitleFormats) if user config has no cypress section', () => {
    mockedFs.existsSync.mockReturnValue(true);
    const userConfig = {
      azure: { organization: 'MyOrg' } // No cypress section
    };
    jest.doMock(defaultConfigFilePath, () => userConfig, { virtual: true });

    const config = loadConfig();

    expect(config.cypress?.specPattern).toBe('cypress/e2e/**/*.{js,jsx,ts,tsx}'); // Default
    expect(config.cypress?.testCaseTitleFormats).toEqual([/^(\d+):\s*(.+)$/.toString()]); // Default
    jest.dontMock(defaultConfigFilePath);
  });

  it('should correctly load config from a specified path', () => {
    const specifiedConfigPath = '/app/custom-configs/my.config.js';
    mockedPath.join.mockImplementationOnce(() => specifiedConfigPath); // For when loadConfig gets path
    
    mockedFs.existsSync.mockReturnValue(true);
    const userConfig = { azure: { project: 'SpecifiedPathProject' } };
    jest.doMock(specifiedConfigPath, () => userConfig, { virtual: true });

    const config = loadConfig(specifiedConfigPath);

    expect(mockedFs.existsSync).toHaveBeenCalledWith(specifiedConfigPath);
    expect(config.azure.project).toBe('SpecifiedPathProject');
    // Defaults should still apply for non-specified parts
    expect(config.cypress?.testCaseTitleFormats).toEqual([/^(\d+):\s*(.+)$/.toString()]);
    jest.dontMock(specifiedConfigPath);
  });

  it('should handle environment variables for azure config', () => {
    process.env.AZURE_DEVOPS_ORG = 'EnvOrg';
    process.env.AZURE_DEVOPS_PROJECT = 'EnvProject';
    process.env.AZURE_DEVOPS_TOKEN = 'EnvToken';
    process.env.AZURE_TEST_PLAN_ID = '12345';

    mockedFs.existsSync.mockReturnValue(false); // No config file
    const config = loadConfig();

    expect(config.azure.organization).toBe('EnvOrg');
    expect(config.azure.project).toBe('EnvProject');
    expect(config.azure.token).toBe('EnvToken');
    expect(config.azure.testPlanId).toBe('12345');
  });

  it('user config azure properties should override environment variables', () => {
    process.env.AZURE_DEVOPS_ORG = 'EnvOrg'; // Will be overridden
    process.env.AZURE_DEVOPS_PROJECT = 'EnvProject'; // Will stay

    mockedFs.existsSync.mockReturnValue(true);
    const userConfig = {
      azure: { organization: 'UserOrgFromFile' } 
    };
    jest.doMock(defaultConfigFilePath, () => userConfig, { virtual: true });

    const config = loadConfig();

    expect(config.azure.organization).toBe('UserOrgFromFile'); // From file
    expect(config.azure.project).toBe('EnvProject'); // From env, as not in file
    jest.dontMock(defaultConfigFilePath);
  });

  it('should handle error during config file loading and return defaults', () => {
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockedFs.existsSync.mockReturnValue(true);
    // Mock require to throw an error for the specific config file path
    jest.doMock(defaultConfigFilePath, () => { throw new Error("Cannot load module"); }, { virtual: true });
    
    const config = loadConfig();

    expect(config.azure.organization).toBe('');
    expect(config.cypress?.testCaseTitleFormats).toEqual([/^(\d+):\s*(.+)$/.toString()]);
    expect(consoleWarnSpy).toHaveBeenCalledTimes(2); // Error loading + Using default
    
    consoleWarnSpy.mockRestore();
    jest.dontMock(defaultConfigFilePath);
  });
});
