import { resolve } from 'node:path'

export default {
  test: {
    fileParallelism: false, //so test files run one after another , added because fo same SQLITE_BUSY error due to parallel operation
    globalSetup: ['src/main/test/global-setup.ts'] // global set up file
  },
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src'),
      '@common': resolve(__dirname, 'src/common')
    }
  }
}
