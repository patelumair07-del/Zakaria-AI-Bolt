import {describe,it,expect} from 'vitest';
import {score,implementation,launch,IP_PERCENT,LPR_PERCENT} from './progress-rubric';
describe('RC32 progress rubric stays evidence-weighted',()=>{
 it('keeps IP at 69 and LPR at 10 until milestones are reviewed',()=>{expect(IP_PERCENT).toBe(69);expect(LPR_PERCENT).toBe(10)});
 it('keeps both rubrics balanced to 100 total points',()=>{expect(implementation.reduce((s,r)=>s+r.weight,0)).toBe(100);expect(launch.reduce((s,r)=>s+r.weight,0)).toBe(100)});
 it('rejects duplicate milestone IDs',()=>{expect(()=>score([{id:'x',title:'x',weight:50,earned:10,detail:''},{id:'x',title:'y',weight:50,earned:0,detail:''}])).toThrow()});
 it('rejects fabricated points and invalid total weight',()=>{expect(()=>score([{id:'a',title:'a',weight:100,earned:101,detail:''}])).toThrow();expect(()=>score([{id:'a',title:'a',weight:90,earned:10,detail:''}])).toThrow()});
});
