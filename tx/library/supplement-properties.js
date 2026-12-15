//
// The properties CodeSystem supplements in use give a concept
//

/**
 * The properties the supplements in use (a provider's supplements) give a code, each with its
 * definition from the supplement (CodeSystem.property: code, uri, type), as cs-cs.js gives a code
 * system's own properties. Added by $expand (ValueSet expander) and $lookup after the provider has
 * answered, so that every provider - FHIR CodeSystems, the built-in ones, sqlite-v2 - reports them
 * the same way, whichever path an expansion takes (A12).
 *
 * @param {CodeSystem[]|null} supplements - the provider's supplements
 * @param {string} code - the code, as the provider has it
 * @param {boolean} [caseSensitive] - case sensitivity of the supplemented code system
 * @returns {Object[]} the properties ({ code, value[x], definition }), in supplement order
 */
function supplementProperties(supplements, code, caseSensitive) {
  const result = [];
  if (!supplements || code == null) {
    return result;
  }
  for (const supplement of supplements) {
    if (typeof supplement.getConceptByCode !== 'function') {
      continue;
    }
    const concept = supplement.getConceptByCode(code, caseSensitive);
    if (!concept || !concept.property) {
      continue;
    }
    const defs = (supplement.jsonObj && supplement.jsonObj.property) || [];
    for (const p of concept.property) {
      result.push({ ...p, definition: defs.find(d => d.code === p.code) });
    }
  }
  return result;
}

module.exports = { supplementProperties };
