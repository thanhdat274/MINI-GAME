const http = require('node:http')
const db = require('./core/db').open()
const port = Number(process.env.PORT || 3001)
const server = http.createServer(require('./request')(db))

module.exports = server
server.db = db
if (require.main === module) {
  server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + server.address().port))
}

