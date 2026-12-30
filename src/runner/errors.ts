import type { Problem } from './java';

type Rule = { id: string; name: string; test: RegExp; title: string; what: string; fix: string };
/** Plain words for common Java messages. "test" looks at the javac code, the exception class and the message. */
export const RULES: Rule[] = [
  { id: 'semicolon', name: "';' expected", test: /expected.*';'|';' expected/, title: 'A semicolon is missing', what: 'Every statement ends with a semicolon.', fix: 'Look at the end of this line, and at the end of the line before it. Add ; there.' },
  { id: 'expected', name: "')' expected, <identifier> expected", test: /expected|illegal\.start|not\.stmt|orphaned|else\.without|catch\.without/, title: 'Something is missing or in the wrong place', what: 'Java expected another sign or word here.', fix: 'Count the brackets ( ) and { }. Check that each statement is inside a method.' },
  { id: 'symbol', name: 'cannot find symbol', test: /cant\.resolve|cannot find symbol/, title: 'Java does not know this name', what: 'The name is not declared, or it is spelled in another way.', fix: 'Check the spelling and the capital letters. Is the variable declared inside this block? Is an import missing?' },
  { id: 'types', name: 'incompatible types', test: /prob\.found\.req|incompatible types/, title: 'The types do not match', what: 'You give a value of one type, but another type is needed here.', fix: 'Compare both types in the message. For text to number use Integer.parseInt(). For double to int write (int).' },
  { id: 'return', name: 'missing return statement', test: /missing\.ret\.stmt|missing return statement/, title: 'A return is missing', what: 'This method promises a value, but one way through it ends without return.', fix: 'Follow every path of your if statements. Each one needs a return with a value.' },
  { id: 'publicclass', name: 'class X is public, should be declared in a file named X.java', test: /class\.public\.should\.be|should be declared in a file/, title: 'The class name and the file name are different', what: 'A public class must be in a file with exactly the same name.', fix: 'Rename the class, or remove the word public.' },
  { id: 'eof', name: 'reached end of file while parsing', test: /premature\.eof|reached end of file/, title: 'A closing bracket is missing', what: 'The file ended before all blocks were closed.', fix: 'Each { needs a }. Check the end of the file and the end of each method.' },
  { id: 'unreported', name: 'unreported exception', test: /unreported\.exception|unreported exception/, title: 'An exception must be handled', what: 'This call can throw a checked exception, and nobody deals with it.', fix: 'Put the line inside try and catch, or add throws to the method heading.' },
  { id: 'nonstatic', name: 'non-static method cannot be referenced from a static context', test: /non-static/, title: 'This needs an object', what: 'A static method, such as main, has no object. The thing you use belongs to an object.', fix: 'Create an object with new and use it, or make the other member static.' },
  { id: 'uninitialized', name: 'variable might not have been initialized', test: /might\.not\.have\.been|might not have been initialized|might already have been/, title: 'The variable may have no value', what: 'There is a path on which this variable never gets a value.', fix: 'Give it a first value where you declare it, for example int n = 0.' },
  { id: 'abstract', name: 'is not abstract and does not override', test: /does\.not\.override\.abstract|does not override abstract|abstract\.cant\.be/, title: 'A promised method is missing', what: 'The class implements an interface or extends an abstract class, but one method is not written.', fix: 'Add the method that the message names. In a class that implements an interface, it must be public.' },
  { id: 'override', name: 'method does not override or implement a method', test: /method\.does\.not\.override|override\.meth|weaker access/, title: 'Nothing is overridden here', what: 'The superclass has no method with this exact name and these parameters, or yours is less visible.', fix: 'Compare the name, the parameters and the word public with the superclass.' },
  { id: 'apply', name: 'cannot be applied to given types', test: /cant\.apply/, title: 'The arguments do not fit', what: 'The method or constructor exists, but it needs other arguments.', fix: 'Compare the number, the order and the types of the arguments with its heading.' },
  { id: 'defined', name: 'variable is already defined', test: /already\.defined/, title: 'This name is already used', what: 'You declare the same name twice in one block.', fix: 'Use another name, or leave out the type to change the first variable.' },
  { id: 'unreachable', name: 'unreachable statement', test: /unreachable|except\.already\.caught|except\.never\.thrown/, title: 'This code can never run', what: 'The lines before it always leave this place, or an earlier catch takes everything.', fix: 'Remove it, or move it before the return or break. Put special exceptions before general ones.' },
  { id: 'text', name: 'unclosed string literal', test: /unclosed/, title: 'A quote is missing', what: 'A text was opened but not closed on the same line.', fix: 'Add the missing " or \' at the end of the text.' },
  { id: 'npe', name: 'NullPointerException', test: /NullPointerException/, title: 'You used something that is null', what: 'A variable has no object, but you call a method or field of it.', fix: 'Find the variable on this line that can be null. Create its object first, or test it with != null.' },
  { id: 'index', name: 'ArrayIndexOutOfBoundsException', test: /IndexOutOfBounds/, title: 'The position does not exist', what: 'Positions go from 0 to length - 1. The message shows the position that you used.', fix: 'Check the loop. Use i < array.length, not <=.' },
  { id: 'number', name: 'NumberFormatException', test: /NumberFormatException/, title: 'This text is not a number', what: 'parseInt() got text that it cannot change to a number.', fix: 'Remove spaces with trim(). Catch the exception for wrong input.' },
  { id: 'arithmetic', name: 'ArithmeticException', test: /ArithmeticException/, title: 'Division by zero', what: 'An int was divided by 0.', fix: 'Test the divisor with if before you divide.' },
  { id: 'cast', name: 'ClassCastException', test: /ClassCastException/, title: 'The object has another type', what: 'You changed the type with a cast, but the real object is of another class.', fix: 'Test it with instanceof first, or correct the type.' },
  { id: 'serial', name: 'NotSerializableException', test: /NotSerializableException/, title: 'This class cannot be saved', what: 'The class in the message does not implement Serializable.', fix: 'Add implements Serializable to that class, or mark the field transient.' },
  { id: 'file', name: 'FileNotFoundException', test: /FileNotFoundException/, title: 'The file was not found', what: 'There is no file with this name, or it cannot be opened.', fix: 'Check the name and the folder. Did the program create the file before?' },
  { id: 'sql', name: 'SQLException', test: /SQL\w*Exception/, title: 'The database refused the command', what: 'Something in the SQL or in the order of the calls is wrong.', fix: 'Read the message. Check the table name, the number of ? values, and that rs.next() comes first.' },
  { id: 'monitor', name: 'IllegalMonitorStateException', test: /IllegalMonitorState/, title: 'The lock is missing', what: 'wait() and notify() work only if the thread holds the lock of that object.', fix: 'Call them inside synchronized, on the same object.' },
  { id: 'connect', name: 'ConnectException', test: /ConnectException/, title: 'Nobody answers at this port', what: 'No server listens at this address and port.', fix: 'Start the server first, and use the same port on both sides.' },
  { id: 'bind', name: 'BindException', test: /BindException/, title: 'The port is already in use', what: 'Another socket already uses this port.', fix: 'Close the old socket, or choose another port.' },
  { id: 'noclass', name: 'ClassNotFoundException', test: /ClassNotFoundException|NoClassDefFound/, title: 'A class was not found', what: 'Java looked for a class with this name and did not find it.', fix: 'Check the class name, the package and the name of your file.' },
  { id: 'overflow', name: 'StackOverflowError', test: /StackOverflow/, title: 'A method calls itself without end', what: 'The calls filled the memory for method calls.', fix: 'Add a condition that ends the calls.' },
  { id: 'state', name: 'IllegalStateException and similar', test: /Illegal\w+Exception/, title: 'The call does not fit the situation', what: 'A method was called at the wrong time or with a wrong value.', fix: 'Read the message. It usually names the reason.' },
];

export type Explained = { title: string; what: string; fix: string; original: string; file: string; line: number };
export function explain(p: Problem): Explained {
  const short = p.code.replace(/^.*\./, '');
  const original = p.kind === 'exception' ? [short || p.code, p.message].filter(Boolean).join(': ') : p.message;
  const rule = RULES.find((r) => r.test.test(p.kind === 'exception' ? p.code : `${p.code} ${p.message}`));
  return {
    title: rule?.title ?? (p.kind === 'exception' ? 'The program stopped with an exception' : 'Java could not compile this line'),
    what: rule?.what ?? (p.kind === 'exception' ? 'Something unexpected happened while the program was running.' : 'The compiler found a mistake here.'),
    fix: rule?.fix ?? 'Read the original message below. The line number shows where to look first.',
    original, file: p.file, line: p.line,
  };
}
