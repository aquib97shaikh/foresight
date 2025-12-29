import { maskSensitiveLogs } from '../logger';

describe('Logger Sensitive Info Masking', () => {
  let originalConsoleLog: typeof console.log;
  let originalConsoleWarn: typeof console.warn;
  let originalConsoleError: typeof console.error;

  beforeAll(() => {
    // Store original implementation
    originalConsoleLog = console.log;
    originalConsoleWarn = console.warn;
    originalConsoleError = console.error;
  });

  afterEach(() => {
    // Restore clean implementation after each test
    console.log = originalConsoleLog;
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
    jest.restoreAllMocks();
  });

  it('allows safe logs through without modification', () => {
    maskSensitiveLogs();
    
    const mockLog = jest.spyOn(console, 'log').mockImplementation(() => {});
    
    // Actually, because maskSensitiveLogs calls originalLog.apply or originalLog.call,
    // we need to spy on originalConsoleLog instead to see what it actually receives.
    mockLog.mockRestore(); // We don't want to mock the wrapper.
    const spyOriginal = jest.spyOn(originalConsoleLog, 'apply').mockImplementation(() => {});
    const spyCall = jest.spyOn(originalConsoleLog, 'call').mockImplementation(() => {});

    console.log('Safe log message');

    expect(spyOriginal).toHaveBeenCalledWith(console, ['Safe log message']);
    expect(spyCall).not.toHaveBeenCalled();
    
    spyOriginal.mockRestore();
    spyCall.mockRestore();
  });

  it('redacts sensitive string logs', () => {
    maskSensitiveLogs();
    const spyCallLog = jest.spyOn(originalConsoleLog, 'call').mockImplementation(() => {});
    const spyCallWarn = jest.spyOn(originalConsoleWarn, 'call').mockImplementation(() => {});
    const spyCallError = jest.spyOn(originalConsoleError, 'call').mockImplementation(() => {});

    console.log('Testing with Consumer Key token');
    console.warn('Here is a Bearer Token text');
    console.error('This has a Client Secret ID inside');

    expect(spyCallLog).toHaveBeenCalledWith(console, expect.stringContaining('[LOG REDACTED: Contains sensitive info (Consumer Key)]'));
    expect(spyCallWarn).toHaveBeenCalledWith(console, expect.stringContaining('[LOG REDACTED: Contains sensitive info (Bearer Token)]'));
    expect(spyCallError).toHaveBeenCalledWith(console, expect.stringContaining('[LOG REDACTED: Contains sensitive info (Client Secret ID)]'));

    spyCallLog.mockRestore();
    spyCallWarn.mockRestore();
    spyCallError.mockRestore();
  });

  it('redacts objects or arrays containing sensitive info', () => {
    maskSensitiveLogs();
    const spyCall = jest.spyOn(originalConsoleLog, 'call').mockImplementation(() => {});

    const sensitiveObject = {
      user: 'admin',
      token: 'AAAAAA_xyz123'
    };

    console.log('Context:', sensitiveObject);

    expect(spyCall).toHaveBeenCalledWith(console, expect.stringContaining('[LOG REDACTED: Contains sensitive info (AAAAAA)]'));
    spyCall.mockRestore();
  });
  
  it('does not crash on objects with circular references', () => {
    maskSensitiveLogs();
    const spyOriginal = jest.spyOn(originalConsoleLog, 'apply').mockImplementation(() => {});

    const obj: any = {};
    obj.self = obj;

    // JSON.stringify will throw on circular references
    console.log('Circular:', obj);

    expect(spyOriginal).toHaveBeenCalledWith(console, ['Circular:', obj]);
    spyOriginal.mockRestore();
  });
});

