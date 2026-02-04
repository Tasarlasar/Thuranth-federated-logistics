module.exports = {
  displayName: 'decision-engine',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/services/decision-engine',
  testMatch: ['<rootDir>/src/**/*.(test|spec).ts'],
  setupFilesAfterEnv: ['<rootDir>/../../jest.setup.js'],
};