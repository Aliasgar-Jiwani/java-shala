# For the teacher: please check these points

Every Java program was compiled and run with JDK 8. The points below are decisions or facts that a program cannot test.

## Decide

| Point | Why |
|---|---|
| **CheerpJ licence.** Ask Leaning Technologies in writing whether a course site of a university is free. | Their pages name personal and educational use and non-commercial open source. They do not name universities. The loader calls itself "Community edition, for personal and non-business use only". Terms: https://cheerpj.com/licensing/ |
| **Exam pattern.** The questions for 2, 5 and 10 marks are practice questions. | The real pattern of the paper was not given. The site calls them "Practice". |
| **Licence of your own content.** Add a LICENSE file if others may reuse the lessons. | None is chosen. |

## Check the facts

| Period | What the site says |
|---|---|
| 1.4 | `finalize()` is deprecated, and it was never sure to run. `System.gc()` is only a request. |
| 2.6 | `suspend()`, `resume()` and `stop()` are unsafe and deprecated, and current Java no longer supports them. The lesson teaches a flag and `interrupt()` beside them. |
| 3.8 | `rmic` and stub files are not needed since Java 5. The tool was removed from newer JDKs. |
| 4.4, 4.7 | The syllabus prints "JListBox" and "JDesctopPane". The site teaches the real names, JList and JDesktopPane, and mentions the printed spelling once. |
| 4.8 | The JDBC-ODBC bridge was removed in Java 8. For MS Access, the lab sheet uses the UCanAccess driver. The MySQL driver class is `com.mysql.cj.jdbc.Driver`. |
| 4.8 | Oracle before 23c does not know `DROP TABLE IF EXISTS`. |
| 5.1, 5.2 | Browsers dropped applets. Java deprecated the Applet API and then removed it. |
| 5.3 | The community server JBoss is now WildFly. Red Hat sells JBoss EAP. |
| 5.3, 5.4 | Tomcat 9 uses `javax.servlet`. Tomcat 10 and newer use `jakarta.servlet`. All lab sheets use Tomcat 9. |

## Practice versions

These periods do not use the real outside system. A note in the period says so.

| Period | What happens in the browser | On a real PC |
|---|---|---|
| 3.4 | Internet addresses are given in the code | DNS |
| 3.5 | `http://fest.college` is a practice site inside JavaShala. The build plan expected the real internet, but browsers do not let Java read other websites. | Any website |
| 3.6, 3.7 | The real `java.net` classes, on a network in memory | Lab sheet |
| 3.8 | A practice RMI registry with the same rules | Lab sheet |
| 4.8 | The real `java.sql` classes with the HSQLDB database | Lab sheet for MySQL, Oracle and MS Access |
| 5.2 | A practice browser that reads the APPLET tag | No current browser runs it |
| 5.3 to 5.7 | A practice servlet server that reads `web.xml` | Lab sheets for Tomcat 9 |
| 5.8 | The main idea of the frameworks in plain Java | Not covered |

## Try the lab sheets once

The lab sheets for a real PC (3.6, 3.7, 3.8, 4.8, 5.3, 5.4) were written from documentation. Nobody has followed them step by step on a college PC yet.
