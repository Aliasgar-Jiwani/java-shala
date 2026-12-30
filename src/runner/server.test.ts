import { expect, test } from 'vitest';
import { hasWindow, messages, needsBrowser, pack } from './server';

test('only windows, applets and databases need the browser', () => {
  expect(needsBrowser('import java.util.*; class A { }')).toBe(false);
  expect(needsBrowser('import java.net.*; import java.io.*;')).toBe(false);
  expect(needsBrowser('import javax.servlet.http.*;')).toBe(false);
  expect(needsBrowser('import javax.swing.*;')).toBe(true);
  expect(needsBrowser('import java.applet.Applet;')).toBe(true);
  expect(needsBrowser('import java.sql.*;')).toBe(true);
  expect(hasWindow('import java.sql.*;')).toBe(false);
});

test('a job is one Base64 value per line, also with other scripts and empty input', () => {
  const lines = pack({ nonce: 'n1', main: 'Main', files: [{ name: 'Main.java', text: '// नमस्ते\nclass Main { }' }], requests: ['GET\n/fest\n'] }).trimEnd().split('\n');
  const read = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
  expect(lines.map(read)).toEqual(['n1', 'Main', '8', '', '1', 'GET\n/fest\n', 'Main.java', '// नमस्ते\nclass Main { }']);
});

test('messages with another nonce are ignored, and the type of an exception stays apart', () => {
  const text = '[[JS n1 stage {"name":"run"}]]\n[[JS fake check {"id":"a","ok":"yes"}]]\n[[JS n1 exception {"type":"java.lang.Error","line":"3"}]]';
  expect(messages(text, 'n1')).toEqual([{ type: 'stage', name: 'run', javaType: '' }, { type: 'exception', line: '3', javaType: 'java.lang.Error' }]);
});
