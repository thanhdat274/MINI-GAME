const {existsSync} = require('node:fs')
const {chromium} = require('playwright')

// Dùng đường dẫn đã cấu hình, Chromium của Playwright hoặc Chrome trên máy.
module.exports = process.env.CHROME_PATH
  ? {executablePath:process.env.CHROME_PATH}
  : existsSync(chromium.executablePath()) ? {} : {channel:'chrome'}
