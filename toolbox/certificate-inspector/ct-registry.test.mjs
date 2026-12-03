import test from 'node:test';
import assert from 'node:assert/strict';
import {ctAssessment,CT_OID} from './ct.mjs';
const id=n=>Array(32).fill(n.toString(16).padStart(2,'0')).join(':');
const log=n=>({log_id:Buffer.alloc(32,n).toString('base64'),description:`Synthetic log ${n}`,key:'fixture',state:{usable:{}}});
const cert={notBefore:'2026-01-01',notAfter:'2026-07-04',extensions:[{oid:CT_OID,decoded:true,value:{entries:[1,2,3,4].map(n=>({logID:id(n)}))}}]};
test('mixed conventional and tiled registry resolves both formats',()=>{const a=ctAssessment(cert,{registry:{operators:[{name:'A',logs:[log(1)],tiled_logs:[log(2)]},{name:'B',tiled_logs:[log(3)]}]}});assert.deepEqual(a.rows.map(r=>r.name),['Synthetic log 1','Synthetic log 2','Synthetic log 3',undefined]);assert.equal(a.distinct,4);assert.equal(a.resolved,false);});
test('tiled-only registry preserves keys and states',()=>{const a=ctAssessment(cert,{registry:{operators:[{name:'B',tiled_logs:[log(3)]}]}});assert.equal(a.rows[2].key,'fixture');assert.ok(a.rows[2].state.usable);});
