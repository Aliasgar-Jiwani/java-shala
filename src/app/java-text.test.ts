import { expect, test } from 'vitest';
import { formatJava, tokens } from './java-text';

test('puts statements and blocks on their own lines', () => {
  expect(formatJava('class A { int x; void f() { x++; } }')).toBe('class A {\n    int x;\n    void f() {\n        x++;\n    }\n}');
});
test('keeps for loops, arrays and texts together', () => {
  expect(formatJava('for (int i = 0; i < 3; i++) System.out.println("a; {b}");')).toBe('for (int i = 0; i < 3; i++) System.out.println("a; {b}");');
  expect(formatJava('String[] c = {"a", "b"}; int x;')).toBe('String[] c = {"a", "b"};\nint x;');
});
test('keeps else, catch and anonymous classes joined', () => {
  expect(formatJava('try { a(); } catch (E e) { b(); } finally { c(); }')).toBe('try {\n    a();\n} catch (E e) {\n    b();\n} finally {\n    c();\n}');
  expect(formatJava('b.add(new L() { public void f() { g(); } }); h();')).toContain('});\nh();');
});
test('tokens join back to the same text', () => {
  const code = 'int x = 5; // note\nString s = "a\\"b"; /* c */ List<String> l;';
  expect(tokens(code).map((t) => t.text).join('')).toBe(code);
  expect(tokens('new Ticket("Aarti")').map((t) => t.kind)).toEqual(['word', '', 'type', '', 'text', '']);
});
