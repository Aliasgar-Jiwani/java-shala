import { expect, test } from 'vitest';
import { explain, RULES } from './errors';

const compile = (code: string, message: string) => explain({ kind: 'compile', file: 'Main.java', line: 3, code, message }).title;
const thrown = (code: string) => explain({ kind: 'exception', file: 'Main.java', line: 3, code, message: '' }).title;

test('compiler messages get the right words', () => {
  expect(compile('compiler.err.expected', "';' expected")).toBe('A semicolon is missing');
  expect(compile('compiler.err.expected', "')' expected")).toBe('Something is missing or in the wrong place');
  expect(compile('compiler.err.cant.resolve.location', 'cannot find symbol')).toBe('Java does not know this name');
  expect(compile('compiler.err.prob.found.req', 'incompatible types: String cannot be converted to int')).toBe('The types do not match');
  expect(compile('compiler.err.missing.ret.stmt', 'missing return statement')).toBe('A return is missing');
  expect(compile('compiler.err.class.public.should.be.in.file', 'class X is public, should be declared in a file named X.java')).toBe('The class name and the file name are different');
  expect(compile('compiler.err.premature.eof', 'reached end of file while parsing')).toBe('A closing bracket is missing');
  expect(compile('compiler.err.unreported.exception.need.to.catch.or.throw', 'unreported exception')).toBe('An exception must be handled');
  expect(compile('compiler.err.non-static.cant.be.ref', 'non-static method f() cannot be referenced')).toBe('This needs an object');
  expect(compile('compiler.err.var.might.not.have.been.initialized', 'variable x might not have been initialized')).toBe('The variable may have no value');
  expect(compile('compiler.err.does.not.override.abstract', 'A is not abstract and does not override abstract method')).toBe('A promised method is missing');
});
test('exceptions get the right words', () => {
  for (const [name, title] of [['java.lang.NullPointerException', 'You used something that is null'], ['java.lang.ArrayIndexOutOfBoundsException', 'The position does not exist'],
    ['java.lang.NumberFormatException', 'This text is not a number'], ['java.lang.ArithmeticException', 'Division by zero'], ['java.lang.ClassCastException', 'The object has another type'],
    ['java.io.NotSerializableException', 'This class cannot be saved'], ['java.io.FileNotFoundException', 'The file was not found'], ['java.sql.SQLException', 'The database refused the command'],
    ['java.lang.IllegalMonitorStateException', 'The lock is missing']] as const) expect(thrown(name)).toBe(title);
});
test('an unknown exception still gives help and its own name', () => {
  const e = explain({ kind: 'exception', file: 'A.java', line: 1, code: 'SeatNotAvailableException', message: 'full' });
  expect(e.original).toBe('SeatNotAvailableException: full');
  expect(e.what).not.toBe('');
});
test('every rule is complete', () => { for (const r of RULES) expect(r.title && r.what && r.fix && r.name).toBeTruthy(); });
