# FHIRPath

A FHIRPath engine for FHIR resources as JSON: it parses expressions, checks them against the FHIR
definitions (are the names real, what type does the expression give), and evaluates them. It is a
port of the Java engine in org.hl7.fhir.core (`FHIRPathEngine`), with the same method names, the
same error messages and message ids, and it runs the same test cases (fhir-test-cases), so the two
give the same answers.

FHIRsmith uses it for its own modules, but it doesn't need the server: this page is how to use it
from another Node.js project, for R4 and R5.

## Installing

```bash
npm install fhirsmith
```

or add it to the dependencies in your project's `package.json` (which is what that command does):

```json
"dependencies": {
  "fhirsmith": "^1.1.4"
}
```

Node.js 24 or later. The package is the whole server, and there is no separate export for the
engine: require the files by path, as below. Nothing here starts the server, reads `config.json`,
or touches the data directory.

### Outside Node.js

The code is CommonJS and written for Node.js. What the engine uses of Node itself is small: `fs`
and `path` (the messages in `translations/`, and the stored definitions), `zlib` (the stored
definitions), `Buffer` (`encode()`, `decode()` and the like), and `perf_hooks` (the time limit).

- Bun and Deno have all of those in their Node.js compatibility, so it should run there, but it
  isn't tested there.
- It doesn't run in a browser as it is: a bundler would have to supply the files that are read
  from disk (`translations/Messages.properties`, the stored definitions) and stand-ins for
  `Buffer` and `zlib`. Nothing in the engine has been arranged for that.

## A first example (R4)

Three things are needed: the definitions of the FHIR version, an engine made with them, and the
resource wrapped as an `Element`.

```js
const { FHIRPathEngine } = require('fhirsmith/library/fhir/fhirpath/fhirpath-engine');
const { Element } = require('fhirsmith/library/fhir/element-model');
const { loadStoredStructures, storedStructuresFile } = require('fhirsmith/library/fhir/stored-structures');

async function main() {
  // the R4 definitions: load once, and share
  const structures = loadStoredStructures(storedStructuresFile('hl7.fhir.r4.core', '4.0.1'));
  const engine = new FHIRPathEngine(structures, { version: '4.0.1' });

  const patient = Element.fromResource({
    resourceType: 'Patient',
    birthDate: '1974-12-25',
    name: [{ use: 'official', family: 'Chalmers', given: ['Peter', 'James'] }, { use: 'usual', given: ['Jim'] }]
  }, structures);

  const given = await engine.evaluate(engine.newFrame(), patient, "name.where(use = 'official').given");
  console.log(given.map(e => e.primitiveValue())); // [ 'Peter', 'James' ]
}

main();
```

`evaluate` is async (terminology and the host's functions may be), and gives a list of `Element`s.
Its first argument is a frame: see below.

## Settings and frames

The engine keeps nothing about a use of it. Everything a parse, a check or an evaluation needs that
can change is in the frame it is given (`FHIRPathEvaluationFrame`, from `fhirpath-settings.js`):

- a copy of the settings (`frame.settings`, frozen when the frame is made)
- the location (`frame.setLocation('Patient.inv-1')`), added to every error message
- the type warnings of the last check (`frame.getTypeWarnings()`)
- what `trace()` logged (`frame.getTraceLog()`, `frame.clearTraceLog()`): the engine never clears it

`engine.newFrame()` makes one from the engine's settings (`engine.getSettings()`, made for the FHIR
version, with `maxExecutionMillis` from the constructor's options). Change those before making
frames, or make a frame from settings of your own:

```js
const { FHIRPathEvaluationFrame } = require('fhirsmith/library/fhir/fhirpath/fhirpath-engine');

engine.getSettings().allowPolymorphicNames = true; // every frame made from now on

const settings = engine.getSettings().copy();
settings.terminologyServiceOptions = { displayLanguage: 'de' };
const frame = new FHIRPathEvaluationFrame(settings); // just this one
```

Evaluation is async, so two evaluations on one engine run at the same time even on one thread: give
each its own frame. A frame can be reused for one evaluation after another, and an evaluation inside
another one (a service that evaluates FHIRPath) can use the same frame. A call without a frame is a
`TypeError`.

The settings (as Java's `FHIRPathEngineSettings`, except that there is no `regexTimeoutMillis`, since
regexes run in linear time here, and no `liquidMode`):

| Setting | |
|---|---|
| `allowPolymorphicNames` | `Observation.valueString` as `(Observation.value as String)`, as authors write it |
| `doImplicitStringConversion` | the string functions work on things that aren't strings |
| `doNotEnforceAsSingletonRule` | `as` on a collection filters it; set for versions before R5 |
| `fhirPathTypesCaseInsensitive` | FHIR type names in `is`, `as` and `ofType` match whatever their case |
| `allowUnknownFunctions` | parse functions nobody knows |
| `legacyMode` | `!=` is true when one side is empty, as some R2 and R3 constraints assume |
| `maxExecutionMillis` | how long an evaluation can take (a minute) |
| `checkWithHostServicesBeforeHand` | ask the services about a name before looking for an element |
| `allowDoubleQuotes` | strings in double quotes too |
| `emitSQLonFHIRWarning` | the type check's SQL on FHIR warnings |
| `terminologyServiceOptions` | passed to the terminology service (see Services) |

## The definitions: R4 and R5

The engine works from the StructureDefinitions of the FHIR version, held in a
`StructureDefinitionContext`. For R4 (4.0.1) and R5 (5.0.0) they come with the package, already
prepared (`library/fhir/structures`), so no FHIR package is downloaded and loading takes a few
tens of milliseconds:

```js
const r4 = loadStoredStructures(storedStructuresFile('hl7.fhir.r4.core', '4.0.1'));
const r5 = loadStoredStructures(storedStructuresFile('hl7.fhir.r5.core', '5.0.0'));
```

Tell the engine which version it is working with, since a few rules differ: `name.given as string`
on a patient with two given names gives both in R4, and is an error (FHIRPATH_AS_COLLECTION) in R5.
The default is R5:

```js
const r4Engine = new FHIRPathEngine(r4, { version: '4.0.1' });
const r5Engine = new FHIRPathEngine(r5, { version: '5.0.0' });
```

A context and an engine can be kept for the life of the process and used for any number of
resources and expressions. Use the same context for the engine and for `Element.fromResource`.

What to know about the stored definitions:

- They are in R6 form: the R4 ones were converted, as the Java engine converts them when it loads
  an R4 package. `fhirVersion` still says 4.0.1, and the elements are R4's.
- They have no documentation: no narrative, no definitions, comments or mappings. Types,
  cardinalities, bindings, constraints and extensions are all there.
- Profiles and extensions of your own can be added to the context with
  `structures.see(structureDefinition)`: they need a snapshot, or the context needs a snapshot
  generator (`library/fhir/snapshot`).

For any other version or package (R4B, R6, an implementation guide), or for the whole definitions,
use `loadStructures` in `library/fhir/fhir-model.js` with a package manager
(`library/fhir/package-manager.js`), which downloads the packages into a folder you give it:

```js
const { loadStructures } = require('fhirsmith/library/fhir/fhir-model');
const { PackageManager } = require('fhirsmith/library/fhir/package-manager');

const packageManager = new PackageManager(['https://packages2.fhir.org/packages'], '/path/to/a/cache/folder');
const r4b = await loadStructures({ packages: ['hl7.fhir.r4b.core#4.3.0'], packageManager });
```

## Resources and results: Element

`Element.fromResource(json, structures)` wraps a resource (parsed JSON; the object is not changed
or copied). XML has to be made JSON first (`library/fhir/fhir-xml.js`).

What comes back from `evaluate` is either part of the resource, or a value the engine made (the
result of `count()`, `=`, `+`, `today()`...), which FHIRPath calls a System value:

| | |
|---|---|
| `e.fhirType()` | `'string'`, `'HumanName'`, `'Patient'`...; for a System value, `'boolean'`, `'integer'`, `'decimal'`, `'date'`, `'Quantity'`... |
| `e.isSystem()` | whether the engine made it |
| `e.isPrimitive()` | whether it has a value and no children of its own |
| `e.primitiveValue()` | the value as text (a number as it was written in the JSON: `1.50` stays `1.50`) |
| `e.value` | the value: a string, boolean or number for a primitive in the resource |
| `e.json` | for a complex element in the resource, its JSON (the object in your resource) |
| `e.getPath()` | where it is in the resource: `Patient.name[0].given[1]` |
| `e.getChildren()`, `e.getChildrenByName('given')` | its children |

Two helpers on the engine turn a result into the usual single answer:

```js
engine.convertToBoolean(await engine.evaluate(engine.newFrame(), patient, 'name.exists()')); // true
engine.convertToString(await engine.evaluate(engine.newFrame(), patient, 'name.given'));     // 'Peter,James,Jim'
```

## Parsing once

An expression used many times should be parsed once; `evaluate` and `check` take the parsed
expression as well as text:

```js
const expr = engine.parse(engine.newFrame(), 'name.given.first()');
for (const p of patients) {
  const result = await engine.evaluate(engine.newFrame(), Element.fromResource(p, structures), expr);
}
```

## Checking an expression

`check` goes through an expression without any data: it throws if a name isn't valid for the types
it could apply to, and returns the types the expression can give.

```js
// check(appContext, frame, rootResourceType, resourceType, context, expression)
const frame = engine.newFrame();
const types = engine.check(null, frame, 'Patient', 'Patient', 'Patient', 'name.given.first()');
types.describe(); // '[http://hl7.org/fhir/StructureDefinition/string]'

engine.check(null, frame, 'Patient', 'Patient', 'Patient', 'name.givn');
// throws PathEngineException, id FHIRPATH_UNKNOWN_NAME:
// The name 'givn' is not valid for any of the possible types: [...HumanName] (@char 6)
```

The context is a type or a path in one (`'Patient.name'`); a list of types checks against any of
them. After a check, `frame.getTypeWarnings()` has what is legal but probably a mistake (comparing a
collection with a single value, say): each has `getMessage()` and `getId()`.

## Errors

- `FHIRPathParseError` (from `parser.js`): the text isn't FHIRPath; it has `line` and `column`.
- `PathEngineException` (from `fhirpath-engine.js`): a check failed, or the evaluation did (a
  function given the wrong thing, a limit passed). It has the message `id` (the ids are the Java
  library's) and where in the expression it happened.

Evaluation is limited to a minute by default (the setting `maxExecutionMillis`, or
`new FHIRPathEngine(structures, { maxExecutionMillis })`), since expressions can come from content
you don't control.

## Variables and constants

Values for `%name` can be given with the call, as lists of elements:

```js
await engine.evaluate(engine.newFrame(), patient, 'name.given.first() = %expected', {
  variables: { expected: [Element.system('String', 'Peter')] }
});
```

`Element.system(type, value)` makes a System value: `'String'`, `'Boolean'`, `'Integer'` take the
JavaScript value. `%resource` and `%rootResource` are the resource given to `evaluate`, unless
`focusResource` and `rootResource` are in the options.

## Services

Some of FHIRPath needs things the engine doesn't have: a terminology server for `memberOf()`, UCUM
for comparing quantities in different units, your own constants and functions. These are given as
services: pass an object with `structures` and the services, in place of the context.

```js
const { TxServerTerminology } = require('fhirsmith/library/fhir/fhirpath/tx-server-terminology');
const { sharedUcumService } = require('fhirsmith/tx/library/ucum-service');

// how the terminology server is reached: post(path, body) gives { status, resource }
const client = {
  async post(path, body) {
    const res = await fetch('https://tx.fhir.org/r4' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/fhir+json', accept: 'application/fhir+json' },
      body: JSON.stringify(body)
    });
    return { status: res.status, resource: await res.json() };
  }
};

const engine = new FHIRPathEngine({
  structures,
  terminology: new TxServerTerminology(client),
  ucum: sharedUcumService(),
  constants: {
    // the type of %name, for check(): a TypeDetails, or null
    resolveType: (engine, appContext, frame, name, mode) => null,
    // the value of %name, for evaluate(): a list of elements, or null
    resolve: async (engine, appContext, frame, name, mode) => (name === 'limit' ? [Element.system('Integer', 2)] : null)
  }
}, { version: '4.0.1' });

await engine.evaluate(engine.newFrame(), patient, "gender.memberOf('http://hl7.org/fhir/ValueSet/administrative-gender')");
await engine.evaluate(engine.newFrame(), patient, "1 'kg' = 1000 'g'"); // true (without UCUM: nothing, since the units can't be compared)
await engine.evaluate(engine.newFrame(), patient, 'name.given.count() > %limit');
```

Each service is optional:

| Service | For | Methods |
|---|---|---|
| `terminology` | `memberOf()`, `%terminologies.expand()`, `.validateVS()`, `.translate()` | `TxServerTerminology`, over any FHIR terminology server |
| `ucum` | quantities in different units | `sharedUcumService()` |
| `constants` | `%name` | `resolveType(engine, appContext, frame, name, mode)`, `resolve(...)` (async) |
| `functions` | functions of your own | `details(engine, name)`, `check(engine, appContext, frame, name, focus, parameterTypes)`, `execute(engine, appContext, frame, focus, name, parameters)` (async) |
| `resources` | `resolve()` | `resolveReference(engine, appContext, frame, url, identifier, refContext)` (async), `findContainingResource(appContext, item)` |
| `conformance` | `conformsTo()` | `conformsTo(engine, appContext, frame, item, url)` (async) |
| `logger` | `trace()` | `log(name, items)`: return true to take the output, else it goes to the frame's trace log |

The `appContext` they are given is whatever was passed as `options.appContext` to `evaluate` (or as
the first argument to `check`): the engine doesn't look at it. The `frame` is the one the use of the
engine was given; a service that evaluates FHIRPath itself can use it.

The terminology service's methods are `resolveValueSet(engine, appContext, frame, url)`,
`resolveConceptMap(...)`, `validateCode(engine, appContext, frame, coded, valueSet, options)`,
`expand(engine, appContext, frame, valueSet, options)` and `translate(engine, appContext, frame,
coded, conceptMap, options)`. The options are the frame's `terminologyServiceOptions`, with
`guessSystem` where the engine adds it. `TxServerTerminology` sends `displayLanguage`, `activeOnly`,
`membershipOnly`, `versionFlexible` and `lenientDisplayValidation` to the server as the parameters of
`$validate-code` (and the first, second and fourth to `$expand`).

If you are porting code written for the Java engine, `engine.setHostServices(hostServices)` takes an
object with the methods of Java's `IHostApplicationServices`; `base-host-services.js` is Java's
`BaseHostServices`, with `registerFunction()` and the `%terminologies` functions.

## What is where

| | |
|---|---|
| `fhirpath-engine.js` | what to require: `FHIRPathEngine`, `PathEngineException`, `FHIRPathEngineSettings`, `FHIRPathEvaluationFrame` |
| `fhirpath-settings.js` | the settings and the frame |
| `parser.js`, `expression-node.js` | the parser and the parsed expression |
| `fhirpath-checker.js`, `type-details.js` | the class, the services, and type checking |
| `fhirpath-execute.js`, `fhirpath-operators.js`, `fhirpath-functions.js`, `fhirpath-strings.js`, `fhirpath-conversions.js`, `fhirpath-documents.js` | evaluation |
| `date-time.js` | dates and times with their precision |
| `date-arithmetic.js` | adding a quantity to a date, date-time or time, and subtracting one (on the text of the value: the result keeps its precision and time zone offset) |
| `base-host-services.js`, `tx-server-terminology.js` | services |
| `../element-model.js` | `Element` |
| `../stored-structures.js`, `../structures/` | the R4 and R5 definitions |
| `../structure-definition-context.js` | the definitions the engine works from |
