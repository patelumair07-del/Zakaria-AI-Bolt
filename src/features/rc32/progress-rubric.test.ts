import {describe,it,expect} from 'vitest';
import {score,implementation,launch,verification,IP_PERCENT,LPR_PERCENT,VP_PERCENT} from './progress-rubric';
describe('RC32 progress rubric stays evidence-weighted',()=>{
 it('separates reassessed implementation, evidence coverage and launch readiness',()=>{expect(IP_PERCENT).toBe(78);expect(VP_PERCENT).toBe(40);expect(LPR_PERCENT).toBe(10);expect(score(verification)).toBe(40)});
 it('keeps both rubrics balanced to 100 total points',()=>{expect(implementation.reduce((s,r)=>s+r.weight,0)).toBe(100);expect(launch.reduce((s,r)=>s+r.weight,0)).toBe(100)});
 it('rejects duplicate milestone IDs',()=>{expect(()=>score([{id:'x',title:'x',weight:50,earned:10,detail:''},{id:'x',title:'y',weight:50,earned:0,detail:''}])).toThrow()});
 it('rejects fabricated points and invalid total weight',()=>{expect(()=>score([{id:'a',title:'a',weight:100,earned:101,detail:''}])).toThrow();expect(()=>score([{id:'a',title:'a',weight:90,earned:10,detail:''}])).toThrow()});
});
