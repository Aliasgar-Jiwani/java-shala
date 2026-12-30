# JavaShala

A free website where MCA students learn Java by writing and running real Java, with nothing to install. Course: SMC3TE2002 Java Programming.

40 periods, 5 games, exam notes with questions and quizzes, a free notebook and a report card. No login, and no server of your own to look after. Progress stays in the student's browser.

## See it on your PC

You need [Node.js](https://nodejs.org) 20 or newer.

```
npm install
npm run build
npm start
```

`npm run start:phone` shows an address for phones on the same Wi-Fi. `npm run dev` is for changing the site: it reloads after each change.

## Publish it on Vercel

1. Push this folder to a repository on GitHub.
2. On [vercel.com](https://vercel.com/new), import the repository and press **Deploy**. Change no settings: `vercel.json` describes the website and the Java server.
3. Open Unit 4, period 1, and press **Run**. The window should open without a download.

The file `.github/workflows/deploy.yml` is for GitHub Pages. If you only use Vercel, switch it off on GitHub: **Actions > Test and publish > ... > Disable workflow**. Otherwise its last step reports an error after each push, because GitHub Pages is not set up. Vercel does not care about that.

If Vercel cannot build the Java server, delete `vercel.json` and choose the framework **Vite**. The site then works without it, and windows run in the browser.

The free plan has 4 hours of processor time a month. A run of a window program with some clicks needs about 1.3 seconds, so this is enough for roughly 10,000 runs. 80 students who all work on window lessons use about 40 minutes of it in one hour. When the time is used up, windows run in the browser until the plan allows it again. The other 30 lessons do not use this server.

One container keeps 24 programs open and lets the others wait in a queue. Tested with 80 students on one container: in normal lab work half of them see their window within 7 seconds, and if all press Run at the same moment, the last one waits about 100 seconds.

You can change the limits with environment variables: `MAX_RUNS` (24 open programs), `MAX_STARTS` (2 start at the same time), `MAX_QUEUE_SECONDS` (150), `MAX_IDLE_SECONDS` (100, then an unused window closes), `MAX_SECONDS` (270 for one run) and `ALLOWED_ORIGINS` (other sites that may use the server).

## Or publish it on GitHub Pages

1. Make a new repository on GitHub with the name `javashala`, and push this folder to its `main` branch.
2. On GitHub, open **Settings > Pages** and choose **GitHub Actions** as the source.
3. Open **Actions**, choose "Test and publish", and press **Run workflow**. Every later push publishes by itself.

The site is then at `https://YOUR-NAME.github.io/javashala/`. It works under any folder name.

GitHub first runs all tests with JDK 8. If one Java solution stops passing its checks, nothing is published.

## Change the content

| What | Where |
|---|---|
| A period: lesson, question, hints, checks | `content/periods/2-7/period.json` |
| Its starter code, solution and tests | `starter/`, `solution/` and `CheckRunner.java` beside it |
| Exam notes, questions and quizzes | `content/exam/unit-1.json` to `unit-5.json` |
| Comparison tables | `content/exam/comparisons.json` |
| Game levels | `src/games/*/levels.json` |
| Word list | `src/content/help.ts` |

Run `npm test` after a change. With JDK 8 installed, `npm run test:java` also runs every program (`npm run test:java -- 2-7` tests one period). Set `JAVA8` to your JDK 8 folder.

## How it works

- **Most programs run on a server**, as in other online compilers: `src/runner/server.ts` sends the code to the public [Compiler Explorer](https://godbolt.org), which has JDK 8. `java-lab/server/Boot.java` runs there and starts the same `LabRunner` as the browser. The student's name and progress are not sent.
- **Windows, applets and the database lesson** (Unit 4, periods 5.1 and 5.2) need a screen and a database. On Vercel they run on **our own Java server** in the folder `server/`: `server.cjs` starts one Java for each student, and `Live.java` sends pictures of the program window and gets the clicks and keys. `src/runner/live.ts` is the page's side.
- **Everything can also run in the browser.** This happens if a server does not answer, and for windows on a host without our server, such as GitHub Pages. Add `?java=browser` before the `#` in the address to test this way.
- `public/runner.html` runs in a hidden frame for that. It loads [CheerpJ](https://cheerpj.com), a Java 8 runtime for browsers, from its own server.
- `public/java/javac.jar` is the real compiler of OpenJDK 8, cut down from 18 MB to 2 MB.
- `java-lab/` is a small helper library: it runs the checks, stops endless loops, and stands in for the network, servlet server, applet browser and RMI registry. `build-lab.sh` builds it for the browser (`javashala-lab.jar`) and for the server (`server.json`). Run it after each change in `java-lab/`.
- `src/` is the website (React and TypeScript).
- After a visit, lessons, notes and games also work offline. Running Java needs the internet.
- Compiler Explorer is a free service without a login or a promise. If a whole class will use the site every day, tell its team about it, or run your own copy and change `SITE` in `src/runner/server.ts`.

## Before you publish

- Read `CONTENT_REVIEW.md`. It lists the facts that a teacher should check.
- Licences are in `public/licences/README.txt`.
