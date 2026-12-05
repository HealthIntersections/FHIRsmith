// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//
// Makes tests/data/fhirpath-check-java.json: what the Java FHIRPathEngine's check() / checkOnTypes()
// says of each test (the types, or the error; the type warnings are in fhir-test-cases) in the fhir-test-cases FHIRPath suite, as FHIRPathTests runs them, so that
// tests/library/fhir/fhirpath-check.test.js can hold the JS port to it.
//
//   javac -proc:none -cp {cp} FPCheck.java
//   java -cp .:{cp} FPCheck {fhir-test-cases}/r5/fhirpath/tests-fhir-r5.xml {input-types} {out.jsonl}
//
// {cp}: org.hl7.fhir.r5/target/classes, org.hl7.fhir.utilities/target/classes and validator_cli.jar
// (for the rest). {input-types}: lines of 'inputfile<tab>resourceType'. The jsonl is turned into
// the fixture (keyed by expression, context, contextType, inputfile, mode) by make-fixture.js here.

import java.io.*;
import java.util.*;
import javax.xml.parsers.*;
import org.w3c.dom.*;
import org.hl7.fhir.r5.context.*;
import org.hl7.fhir.r5.fhirpath.*;
import org.hl7.fhir.utilities.npm.*;
import org.hl7.fhir.r5.terminologies.TerminologyFunctions;

public class FPCheck {
  public static class HS extends BaseHostServices {
    public HS(IWorkerContext c) { super(c);
      registerFunction(new TerminologyFunctions.ExpandFunction());
      registerFunction(new TerminologyFunctions.ValidateVSFunction());
      registerFunction(new TerminologyFunctions.TranslateFunction()); }
    public boolean log(String a, List<org.hl7.fhir.r5.model.Base> f) { return false; }
    public org.hl7.fhir.r5.model.Base resolveReference(FHIRPathEngine e, Object a, String u, org.hl7.fhir.r5.model.Identifier i, org.hl7.fhir.r5.model.Base r) { return null; }
    public org.hl7.fhir.r5.model.Base findContainingResource(Object a, org.hl7.fhir.r5.model.Base i) { return null; }
    public boolean conformsToProfile(FHIRPathEngine e, Object a, org.hl7.fhir.r5.model.Base i, String u) { return false; }
    public org.hl7.fhir.r5.model.ValueSet resolveValueSet(FHIRPathEngine e, Object a, String u) { return null; }
    public boolean paramIsType(String n, int i) { return false; }
  }
  static String esc(String s) { return s == null ? "null" : "\"" + s.replace("\\","\\\\").replace("\"","\\\"").replace("\n","\\n").replace("\r","\\r").replace("\t","\\t") + "\""; }
  public static void main(String[] args) throws Exception {
    // args: testsXml typesFile(name\ttype lines) out
    Map<String,String> inputTypes = new HashMap<>();
    for (String l : new String(java.nio.file.Files.readAllBytes(new File(args[1]).toPath())).split("\n")) { String[] p = l.split("\t"); if (p.length == 2) inputTypes.put(p[0], p[1]); }
    FilesystemPackageCacheManager pcm = new FilesystemPackageCacheManager.Builder().build();
    NpmPackage npm = pcm.loadPackage("hl7.fhir.r5.core", "5.0.0");
    SimpleWorkerContext ctx = new SimpleWorkerContext.SimpleWorkerContextBuilder().withAllowLoadingDuplicates(true).fromPackage(npm);
    FHIRPathEngine fp = new FHIRPathEngine(ctx);
    Document dom = DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(new File(args[0]));
    PrintWriter out = new PrintWriter(new FileWriter(args[2]));
    NodeList groups = dom.getDocumentElement().getElementsByTagName("group");
    for (int gi = 0; gi < groups.getLength(); gi++) {
      Element g = (Element) groups.item(gi);
      if (g.getParentNode() != dom.getDocumentElement()) {
        continue; // only the suite's own groups: not the hacker group (inside <hacker>), which isn't run here
      }
      int ndx = 0;
      for (Node n = g.getFirstChild(); n != null; n = n.getNextSibling()) {
        if (!(n instanceof Element)) continue;
        ndx++;
        Element t = (Element) n;
        if (!"test".equals(t.getTagName())) continue;
        String name = (t.getAttribute("name").isEmpty() ? "??" : t.getAttribute("name")) + " - G " + g.getAttribute("name") + "[" + ndx + "]";
        String mode = t.hasAttribute("mode") ? t.getAttribute("mode") : g.hasAttribute("mode") ? g.getAttribute("mode") : null;
        if ("cda".equals(mode) || "true".equals(t.getAttribute("skipStaticCheck"))) continue;
        Element ex = (Element) t.getElementsByTagName("expression").item(0);
        fp.setHostServices(new HS(ctx));
        fp.setAllowPolymorphicNames("lenient/polymorphics".equals(mode));
        String input = t.getAttribute("inputfile");
        String rt = input.isEmpty() ? null : inputTypes.get(input);
        Object res = rt;
        String result; 
        try {
          ExpressionNode node = fp.parse(ex.getTextContent());
          List<FHIRPathEngine.IssueMessage> w = new ArrayList<>();
          TypeDetails td;
          String ctxType = t.getAttribute("contextType"), ctxt = t.getAttribute("context");
          if (!ctxType.isEmpty()) td = fp.checkOnTypes(res, rt, rt, Arrays.asList(ctxType.split("\\|")), node, w);
          else if (!ctxt.isEmpty()) td = fp.check(res, rt, rt, ctxt, node);
          else if (res == null) td = fp.check(null, null, null, node);
          else td = fp.check(res, rt, rt, rt, node);
          // (the type warnings aren't in the fixture: they're in fhir-test-cases, tests-fhir-r5-warnings.xml)
          result = "{\"name\":" + esc(name) + ",\"ok\":true,\"types\":" + esc(td.toString()) + "}";
        } catch (org.hl7.fhir.r5.fhirpath.FHIRLexer.FHIRLexerException e) {
          result = "{\"name\":" + esc(name) + ",\"parse\":" + esc(e.getMessage()) + "}";
        } catch (Throwable e) {
          result = "{\"name\":" + esc(name) + ",\"ok\":false,\"error\":" + esc(e.getClass().getSimpleName() + ": " + e.getMessage()) + "}";
        }
        out.println(result);
      }
    }
    out.close();
  }
}
