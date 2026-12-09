import { nursery } from '../../config/nursery';

const offerings = [
  ['Fruit trees', 'आम और पपीता', 'Mango and papaya'],
  ['Trees and saplings', 'यूकेलिप्टस (लिप्टस) और सागवान', 'Eucalyptus and teak'],
  ['Home and garden plants', 'फूलों वाले, हाइब्रिड, इनडोर और आउटडोर पौधे', 'Flowering plants, hybrids, and indoor and outdoor plants'],
  ['Garden supplies', 'गमले और खाद', 'Pots and fertiliser'],
];

export default function VisitNursery() {
  return (
    <section className="nursery-visit" id="visit-nursery" aria-labelledby="nursery-visit-title">
      <div className="nursery-about">
        <header>
          <h2 id="nursery-visit-title">About our nursery <span lang="hi">हमारी नर्सरी</span></h2>
          <p>Visit {nursery.name} on Baliya Road in Ghazipur. Speak with {nursery.owner} about choosing plants or setting up a garden.</p>
          <p lang="hi">गाज़ीपुर में बलिया रोड स्थित हमारी नर्सरी आएँ। पौधे चुनने या बगीचा लगवाने के लिए राजू सिंह कुशवाहा से बात करें।</p>
        </header>
        <ul className="nursery-offerings" aria-label="Plants and garden supplies">
          {offerings.map(([title, hindi, english]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{english}</p>
              <p lang="hi">{hindi}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="nursery-visit-card">
        <h3>Plan your visit <span lang="hi">नर्सरी आएँ</span></h3>
        <address>{nursery.address}</address>
        <p><strong>Open 24 hours</strong><span lang="hi">हर दिन, 24 घंटे खुला</span></p>
        <a className="nursery-visit-number" href={nursery.call}>{nursery.phone}</a>
        <div className="nursery-visit-actions">
          <a className="btn btn-primary" href={nursery.directions}>Get directions</a>
          <a className="btn btn-outline" href={nursery.call} lang="hi">फ़ोन करें</a>
        </div>
        <p className="nursery-visit-note">Call ahead to check availability. <span lang="hi">पौधों की उपलब्धता के लिए पहले फ़ोन करें।</span></p>
      </div>
    </section>
  );
}
