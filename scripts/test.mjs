import {decodeAlerts} from './alerts.mjs'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
for(const name of readdirSync('public')){
 const path='public/'+name
 if(name.endsWith('.json')) JSON.parse(readFileSync(path))
 if(name.endsWith('.js')) execFileSync(process.execPath,['--check',path])
}
const num=n=>n<128?[n]:[(n%128)|128,...num(Math.floor(n/128))]
const field=(n,a)=>[n*8+2,...num(a.length),...a]
const str=s=>field(1,[...Buffer.from(s)])
const stamp=Math.floor(Date.now()/1000)
const header=field(1,[...str('2.0'),24,...num(stamp)])
const title=field(10,field(1,str('Teste')))
const entity=field(2,[...str('id'),...field(5,[56,4,...title])])
const data=decodeAlerts(Uint8Array.from([...header,...entity]))
assert.equal(data.stamp,stamp)
assert.equal(data.items[0].title,'Teste')
assert.equal(data.items[0].effect,4)
assert.throws(()=>decodeAlerts(new Uint8Array()))
console.log('Dados, JavaScript e decodificação GTFS-RT verificados.')
