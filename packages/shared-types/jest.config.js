const { createGlobPatternsForDependencies } = require('@nx/jest');

module.exports = {
  displayName: 'shared-types',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/packages/shared-types',
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.[jt]s?(x)',
    '<rootDir>/src/**/*(*.)@(spec|test).[jt]s?(x)',
  ],
  collectCoverageFrom: ['<rootDir>/src/**/*.[jt]s', '!<rootDir>/src/**/*.d.ts'],
  setupFilesAfterEnv: [],
};
