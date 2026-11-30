// RC43: session-only metadata recognition. No network, storage, grading of recitation or religious rulings.
const MODES=["number","name","verses"];
export function makeQuestion(rows,mode,index){
 if(!MODES.includes(mode)||!Number.isInteger(index)||index<0||index>=114||rows.length!==114)throw Error("Invalid practice question.");
 const row=rows[index];
 const label=r=>mode==="number"?String(r.number):mode==="name"?r.englishName:String(r.numberOfAyahs);
 const correct=label(row),others=[];
 if(mode==="verses"){
  const counts=[...new Set(rows.map(r=>r.numberOfAyahs))].filter(n=>n!==row.numberOfAyahs).sort((a,b)=>Math.abs(a-row.numberOfAyahs)-Math.abs(b-row.numberOfAyahs)||a-b);
  others.push(...counts.slice(0,3).map(String));
 }else{
  for(const offset of [17,43,79])others.push(label(rows[(index+offset)%114]));
 }
 const options=[...others];options.splice(index%4,0,correct);
 return {index,mode,prompt:mode==="name"?"Which surah is number "+row.number+"?":mode==="number"?"Which number is "+row.englishName+"?":"How many verses are listed for "+row.englishName+"?",arabic:mode==="name"?"":row.name.trim(),correct,options,explanation:row.number+". "+row.englishName+" — "+row.numberOfAyahs+" verses in the app’s existing numbering.",source:"https://quran.com/"+row.number};
}

export function startSession(mode,scope){
 if(!MODES.includes(mode)||!["all","first","last"].includes(scope))throw Error("Invalid practice settings.");
 const from=scope==="last"?84:0,to=scope==="first"?30:114;
 return {mode,scope,queue:Array.from({length:to-from},(_,i)=>from+i),position:0,results:[],review:false};
}

export function currentIndex(state){return state.queue[state.position]??null;}

export function answerSession(state,rows,choice){
 const index=currentIndex(state);
 if(index===null||state.results.length!==state.position)return state;
 const q=makeQuestion(rows,state.mode,index);
 if(choice!==null&&!q.options.includes(choice))return state;
 return {...state,results:[...state.results,{index,choice,outcome:choice===null?"skipped":choice===q.correct?"correct":"incorrect"}]};
}

export function advanceSession(state){
 if(currentIndex(state)===null||state.results.length!==state.position+1)return state;
 return {...state,position:state.position+1};
}

export function reviewSession(state){
 if(currentIndex(state)!==null)return state;
 const queue=state.results.filter(r=>r.outcome!=="correct").map(r=>r.index);
 if(!queue.length)return state;
 return {...state,queue,position:0,results:[],review:true};
}

export function sessionStats(state){
 return {correct:state.results.filter(r=>r.outcome==="correct").length,incorrect:state.results.filter(r=>r.outcome==="incorrect").length,skipped:state.results.filter(r=>r.outcome==="skipped").length,answered:state.results.length,total:state.queue.length};
}
