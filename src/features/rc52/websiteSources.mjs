// Public source links only. Original Zakaria pages reviewed 2026-11-25; newer entries carry reviewedOn. No live schedule ingestion.
export const SOURCE_REVIEW_DATE="2026-11-25";
const ALLOWED_SOURCE_HOSTS = new Set(["zakariamasjid.org.uk","www.zakariamasjid.org.uk","rbhs.org.uk","www.rbhs.org.uk","rghs.org.uk","www.rghs.org.uk"]);
export const SOURCE_DIRECTORY=Object.freeze([
  {
    "id": "home",
    "group": "Salah",
    "title": "Zakaria Masjid homepage",
    "url": "https://zakariamasjid.org.uk/",
    "description": "Check the current date and published prayer information at the source.",
    "keywords": "prayer jamaat daily dates"
  },
  {
    "id": "timetable",
    "group": "Salah",
    "title": "Salaat timetable",
    "url": "https://www.zakariamasjid.org.uk/salaat-timetable",
    "description": "Find the dated timetable. Confirm the month, venue and beginning or Jamaat column before use.",
    "keywords": "salah salat prayer jumuah jummah iqamah"
  },
  {
    "id": "archive",
    "group": "Salah",
    "title": "Timetable archives",
    "url": "https://www.zakariamasjid.org.uk/salat-timetable-archives",
    "description": "Historical documents are not current prayer times.",
    "keywords": "past previous month"
  },
  {
    "id": "madrasah",
    "group": "Education",
    "title": "Zakaria Madrasah",
    "url": "https://www.zakariamasjid.org.uk/zakaria-madrasah",
    "description": "See the source for Madrasah, Hifz and Nazarah information.",
    "keywords": "hifz naazirah nazarah children application admissions"
  },
  {
    "id": "rida-boys",
    "group": "Education",
    "title": "Rida Boys High School",
    "url": "https://rbhs.org.uk/",
    "description": "Primary school website for its own admissions, term dates, policies and contact information. Confirm current arrangements directly with the school.",
    "keywords": "rida boys high school secondary school admissions term dates",
    "reviewedOn": "2026-11-29"
  },
  {
    "id": "rida-girls",
    "group": "Education",
    "title": "Rida Girls High School",
    "url": "https://rghs.org.uk/",
    "description": "Primary school website for its own admissions, term dates, policies and contact information. Confirm current arrangements directly with the school.",
    "keywords": "rida girls high school secondary school admissions term dates",
    "reviewedOn": "2026-11-29"
  },
  {
    "id": "sanatayn",
    "group": "Education",
    "title": "Sanatain workshops and classes",
    "url": "https://www.zakariamasjid.org.uk/sanatain-workshop-classes",
    "description": "Check published course information and current arrangements directly.",
    "keywords": "sanatayn sanatain study adult"
  },
  {
    "id": "ladies",
    "group": "Education",
    "title": "Ladies Islamic classes",
    "url": "https://www.zakariamasjid.org.uk/ladies-islamic-classes",
    "description": "Check the official page for current learning opportunities.",
    "keywords": "women sisters education"
  },
  {
    "id": "send",
    "group": "Education",
    "title": "SEND Madressah",
    "url": "https://www.zakariamasjid.org.uk/send-madressah",
    "description": "Find the source for additional educational support; contact the centre about individual needs.",
    "keywords": "accessibility additional needs madrasah"
  },
  {
    "id": "about",
    "group": "Community",
    "title": "About Zakaria",
    "url": "https://zakariamasjid.org.uk/about-us",
    "description": "Read the masjid’s own mission, values and service overview.",
    "keywords": "values education community mosque"
  },
  {
    "id": "contact",
    "group": "Community",
    "title": "Contact the masjid or Education Centre",
    "url": "https://zakariamasjid.org.uk/contact",
    "description": "Confirm services, accessibility, opening arrangements and contacts directly.",
    "keywords": "phone address imam scholar funeral marriage nikah events visit"
  }
].map(Object.freeze));
export function safeSourceUrl(value){
  if(typeof value!=="string")return false;
  try{
    const url=new URL(value);
    return url.protocol==="https:"&&url.username===""&&url.password===""&&url.port===""&&url.search===""&&url.hash===""&&ALLOWED_SOURCE_HOSTS.has(url.hostname)&&SOURCE_DIRECTORY.some(s=>s.url===value);
  }catch{return false}
}
export function searchSources(query,group="all"){if(typeof query!=="string"||!["all","Salah","Education","Community"].includes(group))return [];const norm=s=>s.normalize("NFKC").toLowerCase().replace(/[’']/g,"");const terms=norm(query.slice(0,100)).split(/\s+/).filter(Boolean);return SOURCE_DIRECTORY.filter(r=>(group==="all"||r.group===group)&&terms.every(t=>norm(r.title+" "+r.keywords+" "+r.description+" "+r.group).includes(t))&&safeSourceUrl(r.url))}
