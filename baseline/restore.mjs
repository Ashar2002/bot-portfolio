import {copyFileSync, cpSync, existsSync, mkdirSync} from 'node:fs'
import {constants} from 'node:fs'

// Fresh checkouts use masked media. Never replace an existing capture or draft.
if (!existsSync('snapshot')) cpSync('baseline/site', 'snapshot', {recursive:true,errorOnExist:true,force:false})
if (!existsSync('private/portfolio.json')) {
  mkdirSync('private', {recursive:true})
  copyFileSync('baseline/portfolio.json','private/portfolio.json',constants.COPYFILE_EXCL)
}
