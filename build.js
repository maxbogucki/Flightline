const fs = require('node:fs')
const read = (f) => fs.readFileSync(f, 'utf8')
const three = 'node_modules/three/'
const code = [
  'flight.js',
  'world.js',
  'swift.js',
  'tern.js',
  'kestrel.js',
  'vale.js',
  'atlas.js',
  'solace.js',
  'planes.js',
  'cockpit.js',
  'game.js',
]
  .map(read)
  .join('\n')
const html = read('index.html').replace(
  '<!--bundle-->',
  () => `<!--\n${read(three + 'LICENSE')}--> 
<script>const T={};(function(exports){${read(three + 'build/three.cjs')}})(T);</script>
<script>'use strict';${code}</script>`,
)
fs.writeFileSync('Flightline.html', html)
