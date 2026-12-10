/**
 * v150 Islamic student helpers: deterministic, privacy-conscious local tests.
 * No remote calls, Quran audio scoring, mosque syllabus, Groq or user data.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STUDENT_TRACKS, getStudentTrack, isStudentTrack, buildStudentStudyPrompt, nextPracticeTaskIndex, getSelfReviewCards, getLearningJourney, nextLearningJourneyStage, getStudyResources } from "../src/features/student/study-hub.ts";
import { getStudyTopicGuides, getStudyTopicGuide, getStudyTopicGuideNavigation, isStudyTopicGuide } from "../src/features/student/topic-guides.ts";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const view=read("src/components/StudentStudyHub.tsx");
const app=read("src/App.tsx");
const routes=read("src/features/navigation/full-tabs.ts");
const header=read("src/components/Header.tsx");
const home=read("src/components/HomeQuickStart.tsx");
const css=read("src/styles/v150-students.css");
const main=read("src/main.tsx");
const start=read("src/components/StartHere.tsx");
const checks=[];
function check(title,action){checks.push({title,action});}

check("four relevant independent study tracks",()=>assert.deepEqual(STUDENT_TRACKS.map(t=>t.id),["hifz","alim","sanatayn","foundations"]));
check("each track has descriptive text and subject",()=>assert.ok(STUDENT_TRACKS.every(t=>t.title.length>3&&t.description.length>18&&t.topic.length>8)));
check("all track names are unique",()=>assert.equal(new Set(STUDENT_TRACKS.map(t=>t.title)).size,4));
check("only known course IDs are valid",()=>{for(const t of STUDENT_TRACKS)assert.ok(isStudentTrack(t.id));assert.equal(isStudentTrack("biology"),false);assert.equal(isStudentTrack("__proto__"),false);});
check("student track lookup matches fixed registry",()=>{for(const t of STUDENT_TRACKS)assert.equal(getStudentTrack(t.id),t);});
check("next practice step advances in order and stops when all tasks are ticked",()=>{assert.deepEqual([[false,false,false],[true,false,false],[true,true,false],[true,true,true]].map(nextPracticeTaskIndex),[0,1,2,-1]);});
check("Hifz includes sabaq/sabqi/manzil as planning, not grades",()=>assert.deepEqual(getStudentTrack("hifz").tasks.map(t=>t.split(":")[0]),["Sabaq","Sabqi","Manzil"]));
check("Alim includes Arabic and teacher/source checks",()=>assert.match(JSON.stringify(getStudentTrack("alim")),/Arabic.*Hadith|Arabic grammar/));
check("Sanatayn covers foundation subjects",()=>{for(const subject of ["Tafsir","Seerah","Aqeedah","Fiqh"])assert.match(JSON.stringify(getStudentTrack("sanatayn")),new RegExp(subject));});
check("Naazirah / Tajweed / Arabic beginners have an accessible course",()=>assert.match(getStudentTrack("foundations").description,/Naazirah, Tajweed, Arabic/));
check("exactly three fixed practice tasks per track",()=>assert.ok(STUDENT_TRACKS.every(t=>t.tasks.length===3&&new Set(t.tasks).size===3)));
check("all flashcards have visible question and guided answer",()=>assert.ok(STUDENT_TRACKS.every(t=>t.flashcard.front.length>25&&t.flashcard.back.length>65)));
check("each course now has five distinct self-review cards",()=>{for(const t of STUDENT_TRACKS){const cards=getSelfReviewCards(t.id);assert.equal(cards.length,5);assert.equal(new Set(cards.map(card=>card.front)).size,5);assert.ok(cards.every(card=>card.front.length>25&&card.back.length>65));}});
check("expanded review cards remain course-specific",()=>{assert.match(getSelfReviewCards("hifz").map(card=>card.front).join(" "),/revision session|memorisation passage/);assert.match(getSelfReviewCards("alim").map(card=>card.front).join(" "),/Arabic grammar|fiqh question/);assert.match(getSelfReviewCards("sanatayn").map(card=>card.front).join(" "),/Seerah|translation from tafsir/);assert.match(getSelfReviewCards("foundations").map(card=>card.front).join(" "),/Arabic vocabulary|tajweed pronunciation/);});
check("expanded self-review guidance avoids grades and unsupported certification",()=>{for(const t of STUDENT_TRACKS)for(const card of getSelfReviewCards(t.id)){assert.doesNotMatch(card.back,/(?:we|AI|chatbot)\s+(?:can|will)\s+(?:grade|certify|guarantee)/i);assert.doesNotMatch(card.back,/guaranteed certification|automatic grade|issue a fatwa/i);assert.ok(card.back.trim().split(/\s+/).length>=12);}});
check("review decision state is sized from the actual course deck",()=>{assert.match(view,/cardDecisions:getSelfReviewCards\(track\)\.map\(\(\)=>null\)/);assert.match(view,/setCardDecisions\(reviewDeck\.map\(\(\)=>null\)\)/);});
check("every track has three prewritten safe study prompts",()=>assert.ok(STUDENT_TRACKS.every(t=>t.prompts.length===3&&t.prompts.every(p=>p.length>75))));
check("study prompts never ask AI to claim recitation certification",()=>{for(const t of STUDENT_TRACKS)for(const q of t.prompts)assert.doesNotMatch(q,/certify my recitation|issue a fatwa|grade me automatically/i)});
check("all 12 prompt variants map deterministically to fixed text",()=>{for(const t of STUDENT_TRACKS){assert.equal(buildStudentStudyPrompt(t.id,"explain"),t.prompts[0]);assert.equal(buildStudentStudyPrompt(t.id,"quiz"),t.prompts[1]);assert.equal(buildStudentStudyPrompt(t.id,"plan"),t.prompts[2]);}});
check("prompts contain no personal notes or data substitution",()=>assert.doesNotMatch(read("src/features/student/study-hub.ts"),/\$\{reference\}|\$\{notes\}|fetch\(|localStorage|navigator\.mediaDevices/));
check("course interface includes four real selectable buttons",()=>assert.match(view,/STUDENT_TRACKS\.map\(item =>/));
check("selected course is exposed by pressed accessibility state",()=>assert.match(view,/aria-pressed=\{track === item\.id\}/));
check("course switch preserves per-course checklist and reminder",()=>{assert.match(view,/setCourses\(previous=>/);assert.match(view,/const changeTrack=\(next:StudentTrack\)=>/);assert.match(view,/setTrack\(next\)/);});
check("revision checklist is interactive and self-marked only",()=>assert.match(view,/onChange=\{event => \{\s*setCompleted/));
check("study plan offers one clear next action, completion state and persistent keyboard focus",()=>{assert.match(view,/nextPracticeTaskIndex\(completed\)/);assert.match(view,/Mark next step complete/);assert.match(view,/Reset practice steps/);assert.match(view,/This is your personal checklist, not an assessment/);const region=view.slice(view.indexOf('className="v158-next-step"'),view.indexOf('className="v150-study-progress"'));assert.equal((region.match(/<button type="button"/g)||[]).length,1);assert.match(css,/\.v158-next-step button:focus-visible/);});
check("device saving is opt-in and study prompts remain private",()=>{assert.doesNotMatch(view,/fetch\(|localStorage|indexedDB|MediaRecorder|speechRecognition|getUserMedia|audioContext/i);assert.match(view,/not grades, attendance records or a teacher/);assert.match(view,/toggleDeviceSave/);});
check("reminder length limited and autocompletion disabled",()=>assert.match(view,/maxLength=\{90\} autoComplete="off"/));
check("Hifz offers separate Sabaq Sabqi and Manzil portion reminders",()=>{for(const id of ["v158-hifz-sabaq","v158-hifz-sabqi","v158-hifz-manzil"])assert.match(view,new RegExp(id));assert.match(view,/track === "hifz"/);});
check("Hifz portion reminders remain session-only and are excluded from AI and storage",()=>{assert.match(view,/hifzPortions:\{sabaq:string;sabqi:string;manzil:string\}/);assert.match(view,/Reminders stay in this open page only/);assert.match(view,/updateCourse\("hifzPortions"/);assert.match(view,/not added to AI questions, saved to browser storage or uploaded/);});
check("the optional lesson reminder is never part of AI prompts",()=>assert.match(view,/const question = buildStudentStudyPrompt\(track, action\);/));
check("flashcard reveal is keyboard accessible and controlled",()=>{assert.match(view,/aria-expanded=\{flashcardVisible\}/);assert.match(view,/aria-controls="v150-flashcard-answer"/);assert.match(view,/hidden=\{!flashcardVisible\}/);});
check("prepared study prompts are not silently sent",()=>{assert.match(view,/onPrepareChat\(question\)/);assert.doesNotMatch(view, /sendMessage\(|onSend\(|generateWithSafeDemoFallback/);});
check("chat integration puts prompt in composer, never calls sendMessage",()=>{const region=app.slice(app.indexOf("const handlePrepareStudentQuestion"),app.indexOf("const handlePromptClick"));assert.match(region,/setAnswerMode\("study"\)/);assert.match(region,/setInput\(prompt\)/);assert.match(region,/handleNavigate\("chat"\)/);assert.doesNotMatch(region,/sendMessage\(|fetch\(/);});
check("chat history-sharing consent resets OFF when preparing a study question",()=>{const region=app.slice(app.indexOf("const handlePrepareStudentQuestion"),app.indexOf("const handlePromptClick"));assert.match(region,/setIncludeChatHistory\(false\)/);});
check("Student Study Hub is a real populated dedicated existing route",()=>{assert.match(app,/className="v155-study-preserved" hidden=\{activeSection !== "learning-goals"\}/);assert.match(app,/<StudentStudyHub key=\{authSession\?\.user\.id \?\? "guest"\}/);assert.match(routes, /id: "learning-goals", label: "Student Study Hub"/);});
check("prior individual goals remain available behind an optional disclosure",()=>assert.match(app,/<details className="v150-optional-goals">[\s\S]*?<DeenLearningGoals \/>/));
check("Home has a fourth low-emphasis student entry, not another huge card",()=>{assert.match(home,/v150-student-link/);assert.match(home,/onNavigate\("learning-goals"\)/);});
check("main desktop More menu contains a direct student shortcut",()=>assert.match(header,/>Student Study Hub<\/a>/));
check("start page includes students without claiming official classes",()=>assert.match(start,/I’m studying Hifz, Alimiyyah or Sanatayn/));
check("course is discoverable through existing 24-tool Explore directory",()=>assert.match(routes,/Student Study Hub[\s\S]*icon: "✓"/));
check("styling is loaded after previous v149 navigation",()=>assert.match(main,/v149-simple\.css";\s*import "\.\/styles\/v150-students\.css"/));
check("student study plan works on mobile with one column",()=>assert.match(css,/@media\(max-width:650px\)[^{]*\{\.v150-study-grid\{grid-template-columns:1fr\}/));
check("mobile study tracks are easy one-column targets",()=>assert.match(css,/\.v150-study-tracks\{grid-template-columns:1fr\}/));
check("dark reading theme and clear keyboard focus are supported",()=>{assert.match(css,/data-zakaria-theme="forest"/);assert.match(css,/\.v150-study-tracks button:focus-visible/);});
check("all user-facing support remains careful about teachers and fatwas",()=>{assert.match(view,/Teacher first, AI second/);assert.match(view,/does not hear recitation/);assert.match(view,/certify Hifz/);});
check("none of the study hub is represented as official mosque data",()=>assert.doesNotMatch(view,/official programme schedule|official Zakaria course|guaranteed certification|automatic tajweed accuracy/));


check("four guided learning journeys contain four distinct stages each",()=>{for(const t of STUDENT_TRACKS){const stages=getLearningJourney(t.id);assert.equal(stages.length,4);assert.equal(new Set(stages.map(s=>s.id)).size,4);assert.ok(stages.every(s=>s.title.length>8&&s.purpose.length>25&&s.activity.length>25&&s.checkpoint.length>25));}});
check("journey stage progression returns the first unticked stage",()=>{assert.deepEqual([[false,false,false,false],[true,false,false,false],[true,true,false,false],[true,true,true,false],[true,true,true,true]].map(nextLearningJourneyStage),[0,1,2,3,-1]);});
check("journey stage progression handles empty and already-complete lists",()=>{assert.equal(nextLearningJourneyStage([]),-1);assert.equal(nextLearningJourneyStage([true,true]),-1);});
check("Hifz route covers teacher-set portions, sabaq, sabqi and manzil",()=>{const text=JSON.stringify(getLearningJourney("hifz"));for(const term of ["teacher-assigned","sabaq","sabqi","manzil","listen and correct"])assert.match(text,new RegExp(term,"i"));});
check("Alimiyyah route keeps source checking and scholarly questions with teachers",()=>{const text=JSON.stringify(getLearningJourney("alim"));assert.match(text,/assigned text/);assert.match(text,/qualified teacher/);assert.match(text,/ruling/);});
check("Sanatayn route distinguishes source, translation and commentary",()=>{const text=JSON.stringify(getLearningJourney("sanatayn"));assert.match(text,/source text distinct from translation or commentary/);assert.match(text,/assigned material/);});
check("beginner route requires qualified listening for recitation feedback",()=>{const text=JSON.stringify(getLearningJourney("foundations"));assert.match(text,/qualified teacher listen to recitation/);assert.match(text,/cannot certify tajweed/);});
check("journey data is not represented as a formal syllabus or timetable",()=>{assert.match(read("src/features/student/study-hub.ts"),/not a formal syllabus or timetable/);assert.match(view,/not an official syllabus, fixed timetable or qualification/);});
check("journey UI exposes stage progress, personal checkboxes and reset",()=>{assert.match(view,/v167-learning-journey/);assert.match(view,/aria-valuemax=\{journey\.length\}/);assert.match(view,/I've worked through this stage/);assert.match(view,/Reset learning route/);});
check("journey state is session-only and excluded from opt-in saved checkmarks",()=>{assert.match(view,/journeyCompleted:getLearningJourney\(track\)\.map\(\(\)=>false\)/);assert.match(view,/not included in the optional saved course checkmarks/);assert.doesNotMatch(view,/journeyCompleted.*localStorage|savePracticeProgress\([^)]*journeyCompleted/);});
check("journey stylesheet is loaded by the application",()=>assert.match(main,/v167-learning-journeys\.css/));


check("every study track links only to existing internal learning routes",()=>{const allowed=new Set(["surah","quran-references","hadith-guide","scholar"]);for(const t of STUDENT_TRACKS){const items=getStudyResources(t.id);assert.ok(items.length>=2);assert.ok(items.every(item=>allowed.has(item.route)&&item.title.length>4&&item.description.length>30));}});
check("Hifz links Surah Practice and Qur'an References without implying recitation assessment",()=>{const items=getStudyResources("hifz");assert.deepEqual(items.map(item=>item.route),["surah","quran-references"]);assert.match(JSON.stringify(items),/does not assess memorisation or recitation/);});
check("Alimiyyah and Sanatayn link to source study and qualified scholar question preparation",()=>{for(const track of ["alim","sanatayn"]){const routes=getStudyResources(track).map(item=>item.route);assert.ok(routes.includes("hadith-guide"));assert.ok(routes.includes("quran-references"));assert.ok(routes.includes("scholar"));}});
check("beginner route offers Surah Practice and Qur'an reference checking",()=>assert.deepEqual(getStudyResources("foundations").map(item=>item.route),["surah","quran-references"]));
check("study resource buttons navigate through the existing App route handler",()=>{assert.match(view,/onNavigate\(resource\.route\)/);assert.match(app,/onNavigate=\{handleNavigate\}/);assert.match(view,/Open \{resource\.title\}/);});
check("linked study resource styling is loaded",()=>assert.match(main,/v167-study-resources\.css/));


check("topic workbench provides four or five structured guides for every learner track",()=>{for(const t of STUDENT_TRACKS)assert.ok([4,5].includes(getStudyTopicGuides(t.id).length));});
check("topic guides have unique stable IDs and exactly three practical steps",()=>{for(const t of STUDENT_TRACKS){const guides=getStudyTopicGuides(t.id);assert.equal(new Set(guides.map(g=>g.id)).size,guides.length);assert.ok(guides.every(g=>g.steps.length===3&&g.steps.every(step=>step.length>20)));}});
check("Hifz topic workbench covers sabaq, sabqi, manzil and routine planning",()=>assert.deepEqual(getStudyTopicGuides("hifz").map(g=>g.id),["hifz-sabaq","hifz-sabqi","hifz-manzil","hifz-routine"]));
check("Alimiyyah topic workbench covers Arabic, Hadith, Fiqh and Tafsir study methods",()=>assert.deepEqual(getStudyTopicGuides("alim").map(g=>g.id),["alim-arabic","alim-hadith","alim-fiqh","alim-tafsir","alim-revision"]));
check("Sanatayn topic workbench covers Seerah, Aqeedah, Fiqh and Tafsir study methods",()=>assert.deepEqual(getStudyTopicGuides("sanatayn").map(g=>g.id),["sanatayn-seerah","sanatayn-aqeedah","sanatayn-fiqh","sanatayn-tafsir","sanatayn-review"]));
check("beginner topic workbench covers Arabic, Naazirah, Tajweed feedback and lesson review",()=>assert.deepEqual(getStudyTopicGuides("foundations").map(g=>g.id),["beginner-arabic","beginner-reading","beginner-tajweed","beginner-lesson"]));
check("topic prompts are fixed, bounded and do not invent citations or send user notes",()=>{for(const t of STUDENT_TRACKS)for(const g of getStudyTopicGuides(t.id)){assert.ok(g.chatPrompt.length<=500);assert.doesNotMatch(g.chatPrompt,/https?:\/\//);assert.match(g.chatPrompt,/do not/i);}});
check("topic guide resolver cannot return another track's guide",()=>{assert.equal(getStudyTopicGuide("hifz","hifz-sabaq")?.track,"hifz");assert.equal(getStudyTopicGuide("alim","hifz-sabaq"),undefined);});
check("topic guide navigation moves one step within the selected track only",()=>{const guides=getStudyTopicGuides("hifz");assert.deepEqual(getStudyTopicGuideNavigation("hifz",guides[0].id),{previous:undefined,next:guides[1],position:1,total:guides.length});assert.deepEqual(getStudyTopicGuideNavigation("alim",guides[0].id),{previous:undefined,next:undefined,position:0,total:getStudyTopicGuides("alim").length});});
check("topic guide navigation has no previous or next item beyond track boundaries",()=>{const guides=getStudyTopicGuides("foundations");assert.equal(getStudyTopicGuideNavigation("foundations",guides[0].id).previous,undefined);assert.equal(getStudyTopicGuideNavigation("foundations",guides[guides.length-1].id).next,undefined);assert.equal(getStudyTopicGuideNavigation("foundations","unknown").position,0);});
check("topic guide runtime validator rejects unknown tracks and malformed bounded fields",()=>{const g=getStudyTopicGuides("hifz")[0];assert.equal(isStudyTopicGuide({...g,track:"other"}),false);assert.equal(isStudyTopicGuide({...g,title:"x".repeat(121)}),false);assert.equal(isStudyTopicGuide({...g,sourceBoundary:"short"}),false);});
check("topic workbench exposes accessible previous/next controls and states order is only suggested",()=>{assert.match(view,/getStudyTopicGuideNavigation\(track, selectedTopicGuide\.id\)/);assert.match(view,/aria-label="Browse study guides"/);assert.match(view,/aria-label="Previous study guide"/);assert.match(view,/aria-label="Next study guide"/);assert.match(view,/suggested browsing order/);});
check("topic guide validator rejects malformed or oversized prompts",()=>{const g=getStudyTopicGuides("hifz")[0];assert.ok(isStudyTopicGuide(g));assert.equal(isStudyTopicGuide({...g,steps:["bad"]}),false);assert.equal(isStudyTopicGuide({...g,chatPrompt:"x".repeat(501)}),false);});
check("topic workbench selector, source boundary and prepared-chat action are rendered",()=>{assert.match(view,/v168-topic-select/);assert.match(view,/selectedTopicGuide\.sourceBoundary/);assert.match(view,/onPrepareChat\(selectedTopicGuide\.chatPrompt\)/);assert.match(view,/Review the prompt in chat before deciding whether to send it/);});
check("topic selection stays in session state and resets on course change",()=>{assert.match(view,/useState\("hifz-sabaq"\)/);assert.match(view,/setTopicGuideId\(getStudyTopicGuides\(next\)\[0\]\.id\)/);assert.doesNotMatch(view,/topicGuideId.*localStorage|savePracticeProgress\([^)]*topicGuideId/);});
check("topic workbench styles are loaded by the React entry point",()=>assert.match(main,/v168-topic-workbench\.css/));


check("clearing a study session also resets every temporary learning-route stage",()=>{const clearStart=view.indexOf('className="v150-reset-btn"');const clearEnd=view.indexOf("</section>",clearStart);const clear=view.slice(clearStart,clearEnd);assert.match(clear,/setCompleted\(\[false, false, false\]\)/);assert.match(clear,/updateCourse\("journeyCompleted", journey\.map\(\(\) => false\)\)/);assert.match(clear,/learning route, portion reminders and self-review cleared/);});

check("topic guide steps are individually checkable and show current session progress",()=>{assert.match(view,/selectedGuideChecks\.filter\(Boolean\)\.length/);assert.match(view,/checked=\{selectedGuideChecks\[index\]\}/);assert.match(view,/selectedTopicGuide\.steps\.map/);});
check("topic guide checklists are independent per guide and per course",()=>{assert.match(view,/topicGuideChecks:Record<string,boolean\[\]>/);assert.match(view,/\[selectedTopicGuide\.id\]/);assert.match(view,/courses\[track\]\.topicGuideChecks/);});
check("topic guide checklist can be reset without changing other study data",()=>{assert.match(view,/Reset this guide checklist/);assert.match(view,/\[false,false,false\]/);});
check("topic guide checkmarks remain session-only and outside backups or AI prompts",()=>{assert.match(view,/Guide checkmarks stay in this open session only/);assert.match(view,/updateCourse\("topicGuideChecks", \{\}\)/);assert.doesNotMatch(view,/savePracticeProgress\([^)]*topicGuideChecks|buildStudentStudyPrompt\([^)]*topicGuideChecks/);});

check("leaving the mounted Study Hub clears transient work but restores only opted-in checkmarks",()=>{const marker=view.indexOf("const wasPageActiveRef = useRef(isPageActive)");assert.ok(marker>=0);const region=view.slice(marker,view.indexOf("  useEffect(() => {\n    if (skipNextProgressSaveRef.current)",marker));assert.match(region,/if \(isPageActive\)/);assert.match(region,/if \(!wasPageActiveRef\.current\) return/);assert.match(region,/skipNextProgressSaveRef\.current = true/);assert.match(region,/backupReadGenerationRef\.current \+= 1/);assert.match(region,/setCourses\(restoredCourses\(accountId\)\)/);assert.match(region,/setSaveCheckmarks\(readPracticeProgress\(getPracticeStorage\(\), accountId\) !== null\)/);assert.match(region,/setPendingBackup\(null\)/);assert.match(region,/setTopicGuideId\("hifz-sabaq"\)/);assert.match(region,/Unsaved checkmarks, learning-route progress, topic checklists, notes, reminders, recall cards and review work were cleared/);});
check("active recall card builder uses bounded question and answer inputs",()=>{assert.match(view,/maxLength=\{160\}/);assert.match(view,/maxLength=\{600\}/);assert.match(view,/Build your own recall card/);});
check("active recall inputs are required, described and show bounded character counts",()=>{assert.match(view,/v172-recall-question[^\n]*required/);assert.match(view,/v172-recall-answer[^\n]*required/);assert.match(view,/aria-describedby="v172-recall-privacy"/);assert.match(view,/recallQuestionDraft\.length} \/ 160 characters/);assert.match(view,/recallAnswerDraft\.length} \/ 600 characters/);});
check("replacing an active recall card is explicit to the student",()=>{assert.match(view,/recallCard\?"Replace current card":"Save card for this session"/);assert.match(view,/Saving another card replaces the current one/);});
check("active recall answer stays hidden until the student reveals it",()=>{assert.match(view,/aria-expanded=\{recallRevealed\}/);assert.match(view,/recallRevealed && <p className="v172-recall-answer">/);assert.match(view,/Reveal answer/);});
check("active recall cards are isolated per course and session-only",()=>{assert.match(view,/recallCard:\{question:string;answer:string\}\|null/);assert.match(view,/recallQuestionDraft:"",recallAnswerDraft:"",recallCard:null,recallRevealed:false/);assert.match(view,/not saved to your browser, included in backups, uploaded or sent to AI/);});
check("active recall content is erased by Clear this session",()=>{const clearStart=view.indexOf('className="v150-reset-btn"');const clearEnd=view.indexOf("</section>",clearStart);const clear=view.slice(clearStart,clearEnd);for(const token of ['updateCourse("recallQuestionDraft","")','updateCourse("recallAnswerDraft","")','updateCourse("recallCard",null)','updateCourse("recallRevealed",false)'])assert.ok(clear.includes(token),token);});
check("active recall card can be deleted without changing saved checkmarks",()=>{assert.match(view,/Delete this card/);assert.match(view,/updateCourse\("recallCard",null\)/);assert.doesNotMatch(view,/savePracticeProgress\([^)]*recallCard|createStudyProgressBackup\([^)]*recallCard/);});
check("active recall stylesheet is loaded and includes keyboard and forest theme states",()=>{assert.match(main,/v172-active-recall\.css/);const style=read("src/styles/v172-active-recall.css");assert.match(style,/focus-visible/);assert.match(style,/data-zakaria-theme="forest"/);});

let passed=0;
for(const t of checks){t.action(); console.log("PASS v150 "+(++passed)+": "+t.title)}
console.log("v150 Islamic Student Study Hub: "+passed+"/"+checks.length+" passed; local only, no AI provider call.");
