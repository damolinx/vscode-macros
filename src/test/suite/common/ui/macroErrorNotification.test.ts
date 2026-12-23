import * as vscode from 'vscode';
import * as assert from 'assert';
import { basename } from 'path';
import { findErrorLocation } from '../../../../common/ui/macroErrorNotification';
import { CodeSnapshot } from '../../../../runtime/macros/code/codeSnapshot';

suite(`Suite: ${basename(__filename, '.test.js')}`, () => {
  test('should parse JavaScript stack traces', () => {
    const uri = vscode.Uri.file('/Users/testUser/productivity/testMacro.macro.js');
    const stack = [
      'productivity/testMacro.macro.js:2',
      '  throw new Error();',
      '  ^',
      '',
      'Error:',
      '\tat main (productivity/testMacro.macro.js:2:9)',
      '\tat productivity/testMacro.macro.js:5:1',
    ].join('\n');

    assertLocation(parseLocation(uri, stack), uri, 1, 8);
  });

  test('should parse TypeScript stack traces', () => {
    const uri = vscode.Uri.file('C:\\Users\\testUser\\productivity\\test macro.ts');
    const stack = [
      '[@001] productivity/test macro.js:3',
      '    throw new Error();',
      '    ^',
      '',
      'Error:',
      '    at main (c:\\Users\\testUser\\productivity\\test macro.ts:2:9)',
      '    at c:\\Users\\testUser\\productivity\\test macro.ts:5:1',
    ].join('\n');

    assertLocation(parseLocation(uri, stack), uri, 1, 8);
  });

  test('should parse stack frames without function names', () => {
    const uri = vscode.Uri.file('/Users/testUser/macros/test.macro.js');
    const stack = 'Error:\n    at /Users/testUser/macros/test.macro.js:5:1';
    assertLocation(parseLocation(uri, stack), uri, 4, 0);
  });

  test('should parse file URIs', () => {
    const uri = vscode.Uri.parse('file:///Users/testUser/macros/test.macro.js');
    const stack = 'Error:\n    at main (file:///Users/testUser/macros/test.macro.js:10:5)';
    assertLocation(parseLocation(uri, stack), uri, 9, 4);
  });

  test('should resolve filename-only stack frames', () => {
    const uri = vscode.Uri.file('/Users/testUser/macros/test.macro.js');
    const stack = 'Error:\n    at main (test.macro.js:10:5)';
    assertLocation(parseLocation(uri, stack), uri, 9, 4);
  });

  test('should resolve relative paths', () => {
    const uri = vscode.Uri.file('/Users/testUser/macros/test.macro.js');
    const stack = 'Error:\n    at main (macros/test.macro.js:10:5)';
    assertLocation(parseLocation(uri, stack), uri, 9, 4);
  });

  test('should not confuse unrelated absolute paths with the same filename', () => {
    const macroUri = vscode.Uri.file('/Users/testUser/macros/test.macro.js');
    const otherUri = vscode.Uri.file('/Users/testUser/other/test.macro.js');
    const stack = 'Error:\n    at main (/Users/testUser/other/test.macro.js:10:5)';
    assertLocation(parseLocation(macroUri, stack), otherUri, 9, 4);
  });

  test('should reject unrelated relative paths', () => {
    const uri = vscode.Uri.file('/Users/testUser/macros/test.macro.js');
    const stack = 'Error:\n    at main (other/test.macro.js:10:5)';
    assert.strictEqual(parseLocation(uri, stack), undefined);
  });

  test('should return undefined when no location exists', () => {
    const uri = vscode.Uri.file('/Users/testUser/macros/test.macro.js');
    assert.strictEqual(parseLocation(uri, 'Error: Something failed'), undefined);
  });

  function parseLocation(macroUri: vscode.Uri, stack: string) {
    const snapshot = { macroUri } as CodeSnapshot;
    return findErrorLocation(snapshot, stack);
  }

  function assertLocation(
    location: ReturnType<typeof findErrorLocation>,
    uri: vscode.Uri,
    line: number,
    character: number,
  ) {
    assert.ok(location, 'Expected an error location');
    assert.strictEqual(location.uri.toString(), uri.toString());
    assert.deepStrictEqual(location.range, new vscode.Range(line, character, line, character));
  }
});
