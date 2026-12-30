#!/bin/sh
# Rebuilds public/java/javashala-lab.jar (for the browser), public/java/server.json (for Compiler Explorer)
# and server/lib (for our own Java server)
# with JDK 8. Set JAVA8 to your JDK 8 folder. Needs Node.js too.
set -e
cd "$(dirname "$0")"
JAVA8="${JAVA8:-/usr/lib/jvm/java-8-openjdk-amd64}"
OUT=$(mktemp -d)
"$JAVA8/bin/javac" -encoding UTF-8 -XDignore.symbol.file -cp "$JAVA8/lib/tools.jar" -d "$OUT" $(find java-lab/src -name '*.java')
"$JAVA8/bin/jar" cf public/java/javashala-lab.jar -C "$OUT" .
# Our own server: the same jars, and Live.java, which films the program window.
rm -rf "$OUT"; mkdir "$OUT"; mkdir -p server/lib
cp public/java/javac.jar public/java/javashala-lab.jar public/java/hsqldb.jar server/lib/
"$JAVA8/bin/javac" -encoding UTF-8 -cp public/java/javashala-lab.jar -d "$OUT" java-lab/server/Live.java
"$JAVA8/bin/jar" cf server/lib/live.jar -C "$OUT" .
# Compiler Explorer gets the same classes without debug tables, packed as small as possible: they are sent with each run.
rm -rf "$OUT"; mkdir "$OUT"
"$JAVA8/bin/javac" -encoding UTF-8 -g:none -XDignore.symbol.file -cp "$JAVA8/lib/tools.jar" -d "$OUT" $(find java-lab/src -name '*.java')
"$JAVA8/bin/jar" cf "$OUT.jar" -C "$OUT" .
"$JAVA8/bin/pack200" --effort=9 --strip-debug --no-keep-file-order "$OUT.pack.gz" "$OUT.jar"
node -e 'const f=require("fs");f.writeFileSync("public/java/server.json",JSON.stringify({source:f.readFileSync("java-lab/server/Boot.java","utf8"),lab:f.readFileSync(process.argv[1]).toString("base64")}))' "$OUT.pack.gz"
rm -rf "$OUT" "$OUT.jar" "$OUT.pack.gz"
