import {preview} from 'astro'
await preview({configFile:false,outDir:'./.local-public/',server:{host:'127.0.0.1',port:4322}})
