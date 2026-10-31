import type { NavSection } from "../features/navigation/full-tabs";
/** Official-source links; no live news, admissions, opening hours or endorsement claims. */
const destinations = [
 {name:"Zakaria Masjid",kind:"Masjid",href:"https://www.zakariamasjid.org.uk/",desc:"Masjid website, official notices and service information."},
 {name:"Zakaria Salaat timetable",kind:"Salah",href:"https://www.zakariamasjid.org.uk/salaat-timetable",desc:"Check the current dated timetable; beginning and jamaat times can differ."},
 {name:"Zakaria Madrasah",kind:"Learning",href:"https://www.zakariamasjid.org.uk/zakaria-madrasah",desc:"Original source for Madrasah, Nazirah and Hifz enquiries."},
 {name:"Zakaria Education Centre",kind:"Learning",href:"https://www.zakaria.org.uk/",desc:"Wider Zakaria education and community source."},
 {name:"Rida Boys High School",kind:"Schools",href:"https://rbhs.org.uk/",desc:"School information should be checked directly with its official site."},
 {name:"Rida Girls High School",kind:"Schools",href:"https://rghs.org.uk/",desc:"School information should be checked directly with its official site."},
 {name:"Rida Early Years Nursery",kind:"Nursery",href:"https://ridanursery.org.uk/",desc:"Nursery information for parents and carers on its own website."}
] as const;
const pathways: ReadonlyArray<{page:NavSection;label:string;description:string}>=[
 {page:"learning-goals",label:"Student Study Hub",description:"Hifz, Alimiyyah, Sanatayn and Arabic self-revision."},
 {page:"jamaat",label:"Salah & jamaat",description:"Source-led prayer information rather than guessed times."},
 {page:"scholar",label:"Ask a scholar",description:"Prepare complex religious questions for a qualified person."},
 {page:"chat",label:"Ask Zakaria AI",description:"General Islamic/Deen questions, not just course work."}
];
export function ZakariaNetworkDirectory({onNavigate}:{onNavigate:(page:NavSection)=>void}){
 return <section className="v154-community-network page-content" aria-labelledby="v154-network-heading">
  <p className="full-page-kicker">ZAKARIA NETWORK · OFFICIAL LINKS</p>
  <h2 id="v154-network-heading">The Masjid, Rida schools, nursery and education</h2>
  <p>The original community scope remains together. These are outbound official sources, <strong>not live synced feeds</strong> or an implication that the institutions endorse this independent AI.</p>
  <div className="v154-network-grid">{destinations.map(x=><article className="v154-network-card" key={x.href}>
    <small>{x.kind} · Source link</small><h3>{x.name}</h3><p>{x.desc}</p><a href={x.href} target="_blank" rel="noopener noreferrer">Open official website ↗</a>
  </article>)}</div>
  <h3>Continue inside Zakaria AI</h3>
  <div className="v154-pathway-grid">{pathways.map(x=><button type="button" key={x.page} onClick={()=>onNavigate(x.page)}><strong>{x.label} →</strong><span>{x.description}</span></button>)}</div>
  <p className="v154-source-note">Do not rely on undated class times, contact names, availability, events or Salah times. Open the source, check the published date, and confirm with the institution when necessary.</p>
 </section>;
}
