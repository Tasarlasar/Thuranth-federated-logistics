module.exports = {
  displayName: 'notification-service',
  testMatch: ['<rootDir>/src/**/*.(test|spec).ts'],
  preset: 'ts-jest',
  testEnvironment: 'node',
  testTimeout: 10000,
  moduleNameMapper: {
    '^@thuranth/shared-types$': '<rootDir>/../../packages/shared-types/src/index.ts',
    '^@thuranth/shared-utils$': '<rootDir>/../../packages/shared-utils/src/index.ts',
    '^@thuranth/database$': '<rootDir>/../../packages/database/src/index.ts',
  },
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.spec.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
  ],
};