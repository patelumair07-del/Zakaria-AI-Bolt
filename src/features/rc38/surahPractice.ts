import {SURAHS} from "../../zakaria-ai/quran/surahs";
export function practiceQuestion(index:number){
 if(!Number.isInteger(index)||index<0||index>=114)throw Error("Invalid practice index.");
 const answer=SURAHS[index];const options=[answer.number,SURAHS[(index+17)%114].number,SURAHS[(index+43)%114].number,SURAHS[(index+79)%114].number].sort((a,b)=>a-b);
 return {name:answer.englishName,arabic:answer.name,number:answer.number,options};
}
