module.exports = {
  testEnvironment: 'node',
  globalSetup: '<rootDir>/tests/global-setup.js',
  setupFiles: ['<rootDir>/tests/ocl/ocl-test-setup.js'],
  setupFilesAfterEnv: [
    '<rootDir>/tests/setup.js',
    '<rootDir>/tests/ocl/ocl-test-teardown.js'
  ],
  testMatch: [
    '<rootDir>/tests/**/*.test.js',
    '<rootDir>/tests/**/*.spec.js'
  ],
  collectCoverageFrom: [
    '*.js',
    '**/*.js',
    '!node_modules/**',
    '!tests/**',
    '!coverage/**'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 600000,
  maxWorkers: 1,
  // The test files run one at a time in one worker process, which is replaced once it holds this
  // much after a file: each test file leaves some of what it loaded behind (about 19 MB of heap
  // and 0.4 MB of compiled code a file, 2026-12), and with every file in one process - jest's own,
  // which is where they run without this setting - 560 files came to 10 GB of heap and filled V8's
  // code space, which --max-old-space-size doesn't enlarge: the run aborted with "last resort; GC
  // in old space requested" while compiling a regex. With it the whole run peaks at 4 GB
  workerIdleMemoryLimit: '4GB',
  // Transform fast-xml-parser for Jest compatibility if needed
  transform: {
    "node_modules/fast-xml-parser/.*\\.js$": "babel-jest",
    // parse5 8 and the entities 9 it uses are ES modules only. Node 24 require()s them (the server
    // does), but jest's module loader doesn't, so jest turns them into CommonJS
    "node_modules/(parse5|entities)/dist/.*\\.js$": ["babel-jest", { plugins: ["@babel/plugin-transform-export-namespace-from", "@babel/plugin-transform-modules-commonjs"] }]
  },
  // jest transforms nothing in node_modules unless it's let through here
  transformIgnorePatterns: ["/node_modules/(?!(parse5|entities)/)"],
  // Make sure Jest can resolve the fast-xml-parser module
  moduleNameMapper: {
    "^fast-xml-parser$": "<rootDir>/node_modules/fast-xml-parser"
  }
};
