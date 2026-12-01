/**
 * Contact records were rechecked against the masjid's public contact page on
 * 1 December 2026. This is not evidence of an official relationship.
 * Never infer visitor facilities, schedules, permissions or safety features.
 */
export function OfficialContactCard() {
  return <section className="page-content zd-official-contact" aria-labelledby="official-contact-title">
    <h3 id="official-contact-title">Contact details from the official website</h3>
    <p><strong>Zakaria Masjid:</strong> 2 Chapel Street, Dewsbury, WF12 9NQ · 01924 461427</p>
    <p><strong>Zakaria Education Centre:</strong> 39 Warren Street, Dewsbury, WF12 9LX · 01924 925915</p>
    <p><small>Source checked: 1 December 2026 against the official contact page. This independent app is not the masjid's official service. Contact information can change; confirm on the official site before travelling. Parking, accessibility, women's facilities and current opening/iqamah times are not verified here.</small></p>
    <p><a href="https://www.zakariamasjid.org.uk/contact" target="_blank" rel="noopener noreferrer">Check current official contact details ↗</a></p>
  </section>;
}
