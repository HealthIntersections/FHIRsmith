const {CodeSystemProvider} = require("./cs-api");

class BaseCSServices extends CodeSystemProvider {

  _addProperty(params, type, name, value, language = null) {

    const property = {
      name: type,
      part: [
        {name: 'code', valueCode: name},
        {name: 'value', valueString: value}
      ]
    };

    if (language) {
      property.part.push({name: 'language', valueCode: language});
    }

    params.push(property);
  }


  _addCodeProperty(params, type, name, value, language = null, description = null) {

    const property = {
      name: type,
      part: [
        {name: 'code', valueCode: name},
        {name: 'value', valueCode: value}
      ]
    };

    if (language) {
      property.part.push({name: 'language', valueCode: language});
    }
    if (description) {
      property.part.push({name: 'description', valueString: description});
    }

    params.push(property);
    return property;
  }

  _addDateTimeProperty(params, type, name, value) {

    const property = {
      name: type,
      part: [
        {name: 'code', valueCode: name},
        {name: 'value', valueDateTime: value}
      ]
    };
    params.push(property);
    return property;
  }

  _addStringProperty(params, type, name, value, language = null) {

    const property = {
      name: type,
      part: [
        {name: 'code', valueCode: name},
        {name: 'value', valueString: value}
      ]
    };

    if (language) {
      property.part.push({name: 'language', valueCode: language});
    }

    params.push(property);
    return property;
  }


  // Helper to check if a property should be included
  _hasProp = (props, name, defaultValue = true) => {
    if (!props || props.length === 0) {
      return defaultValue;
    }
    const lowerName = name.toLowerCase();
    return props.some(p =>
      p.toLowerCase() === lowerName || p === '*'
    );
  };

  /**
   * A code regex filter on a small code system held in memory: the concepts whose code the regex
   * matches (the whole code: 'a|b' is ^(?:a|b)$). A provider opts in - doesFilter says yes to
   * code regex, and filter() puts this list in its filter set - where walking every code is cheap.
   * Not for large code systems (ICD-11, NDC...), nor grammars, which have no list to walk.
   * An invalid regex is refused, 422 INVALID_REGEX
   *
   * @param {String} value - the filter's value
   * @param {Object[]} concepts - every concept of the code system
   * @param {function(Object): String} [codeOf] - a concept's code
   * @returns {Object[]} the concepts that match, in the order given
   */
  _regexFilterList(value, concepts, codeOf = (c) => c.code) {
    const regex = this.compileFilterRegex(value);
    const list = [];
    for (const concept of concepts) {
      this.opContext.deadCheck('cs:regexFilter');
      if (regex.test(codeOf(concept))) {
        list.push(concept);
      }
    }
    return list;
  }
}


module.exports = {
  BaseCSServices
};