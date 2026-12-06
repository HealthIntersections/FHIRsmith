const { noteLoadedRelease, heldReleaseVersion } = require('../../tx/sct/editions');

// a translation into an edition names the release the source depends on only when this
// server holds it; otherwise just the edition
describe('heldReleaseVersion', () => {
  const INTL = '900000000000207008';

  test('a release the server has not loaded is reported as its edition', () => {
    expect(heldReleaseVersion(INTL, '19990131')).toBe(`http://snomed.info/sct/${INTL}`);
  });

  test('a loaded release is reported as itself', () => {
    noteLoadedRelease(`http://snomed.info/sct/${INTL}/version/19990731`);
    expect(heldReleaseVersion(INTL, '19990731')).toBe(`http://snomed.info/sct/${INTL}/version/19990731`);
    // another release of the same edition is still not held
    expect(heldReleaseVersion(INTL, '19990131')).toBe(`http://snomed.info/sct/${INTL}`);
  });

  test('the test edition (xsct) is noted by module and date too', () => {
    noteLoadedRelease('http://snomed.info/xsct/31000003106/version/20250909');
    expect(heldReleaseVersion('31000003106', '20250909')).toBe('http://snomed.info/sct/31000003106/version/20250909');
  });

  test('no release stated, or a version that is not a release: just the edition', () => {
    noteLoadedRelease(`http://snomed.info/sct/${INTL}`);
    noteLoadedRelease(null);
    expect(heldReleaseVersion(INTL, null)).toBe(`http://snomed.info/sct/${INTL}`);
    expect(heldReleaseVersion(INTL, undefined)).toBe(`http://snomed.info/sct/${INTL}`);
  });
});
