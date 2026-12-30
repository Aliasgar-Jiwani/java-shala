import in.javashala.lab.Check;
import java.applet.*;
import java.awt.*;
import in.javashala.lab.AppletHost;
import in.javashala.lab.LabFiles;

/** Tests the student's code for period 5-2. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("page", () -> { String value = AppletHost.param(LabFiles.get("fest.html"), "text"); Check.that(value != null && !value.trim().isEmpty(), "a tag like <param name=\"text\" value=\"...\"> inside the applet tag", "no parameter named text"); });
        Check.run("reads", () -> { Banner b = (Banner) AppletHost.prepare(new Banner(), "text", "Tech Day"); b.init(); Check.equal("text for the parameter \"Tech Day\"", "Tech Day", b.text); });
        Check.run("default", () -> { Banner b = (Banner) AppletHost.prepare(new Banner()); b.init(); Check.equal("text without a parameter", "College Fest", b.text); });
        Check.run("opens", () -> { Banner b = (Banner) AppletHost.prepare(new Banner()); Check.contains(Check.output(() -> b.openEvents()), "Browser opens: http://localhost/fest/events.html"); });
    }
}
