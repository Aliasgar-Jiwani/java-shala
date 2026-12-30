import { useScrollMemory, link } from '../app/router';
import { update, useStore } from '../app/store';
import { CopyButton } from '../components/Text';
import { Page } from '../components/Shell';

const LIST: [string, string[]][] = [
  ['1. Plan', ['I chose my own idea, for example a library, a canteen, a bus pass or a sports club.', 'I wrote in five lines what the program does and who uses it.', 'I listed my classes with their fields and methods on paper.']],
  ['2. Unit 1: classes', ['I have at least three classes, with constructors.', 'One class extends another, and one method is overridden.', 'I use one interface.']],
  ['3. Unit 2: safety', ['Wrong input never closes the program.', 'I wrote my own exception class.', 'Two threads can work at the same time without wrong numbers.']],
  ['4. Unit 3: saving', ['The data is still there after I start the program again.', 'I make a backup copy of the file.']],
  ['5. Units 4 and 5: a face for the program', ['It has a Swing window with a form and a table, or web pages with servlets.', 'It uses a database, or I can explain how I would add one.']],
  ['6. Test with a classmate', ['A classmate used it for five minutes without my help.', 'I wrote down two things that confused them.', 'I changed at least one of them.', 'I can explain every class to my teacher.']],
];
const NOTE = 'Please test my Java program for five minutes.\n1. What do you think it does?\n2. Try to add something. What was difficult?\n3. Type something wrong on purpose. What happened?\n4. What would you change first?';

export default function Project() {
  const done = useStore((s) => s.project);
  useScrollMemory('project');
  const all = LIST.flatMap(([, items]) => items);
  const count = all.filter((x) => done[x]).length;
  return (
    <Page className="project" band={<>
      <h1>Annual Day</h1>
      <p className="lead">Your final project. Take the ticket booking system and change it into your own idea.</p>
      <div className="meter" role="status"><progress max={all.length} value={count} aria-hidden /><strong>{count} of {all.length} done</strong></div></>}>
      <p>You already have all the parts in your periods. Open a period, choose "Copy code for your PC" in its menu, and build on it. Work in the <a href={link('notebook')}>Rough Notebook</a> or in an editor on your PC.</p>
      {LIST.map(([title, items]) => (
        <fieldset key={title}><legend>{title}</legend>{items.map((x) => (
          <label key={x} className="tick"><input type="checkbox" checked={!!done[x]} onChange={(e) => update((s) => ({ project: { ...s.project, [x]: e.target.checked } }))} /><span>{x}</span></label>
        ))}</fieldset>
      ))}
      <section className="brief"><h2>Questions for your tester</h2><p style={{ whiteSpace: 'pre-line' }}>{NOTE}</p><CopyButton text={NOTE} label="Copy the questions" className="btn small" /></section>
    </Page>
  );
}
