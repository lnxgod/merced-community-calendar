import Icon from './Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import '../holiday-links.css';
const organizationLogo = `${import.meta.env.BASE_URL}assets/gamechangers-ai-logo.png`;
const googlePlayUrl = 'https://play.google.com/store/apps/details?id=org.gamechangersai.aroundtown';
const appStoreUrl = 'https://apps.apple.com/us/app/around-town-central-valley/id6832053925';
const wonderlandEndsAt = Date.parse('2026-12-12T16:00:00-08:00');
export function Header({ onAbout, onSubscribe }) {
  return <header className="site-header">
    <div className="brand-lockup">
      <a className="organization-logo" href="https://gamechangersai.org/" aria-label="GameChangers AI home"><img src={organizationLogo} alt="GameChangers AI logo" width="88" height="88" /></a>
      <div className="brand-copy">
        <a href="#" className="brand" aria-label="Around Town home"><strong>Around Town</strong></a>
        <a className="brand-credit" href="https://gamechangersai.org/"><span>by</span> <strong>GameChangers AI</strong></a>
        <p className="brand-communities">Merced · Atwater · McSwain</p>
      </div>
    </div>
    <nav aria-label="Main navigation"><a href="#events">Events</a><button onClick={onAbout}>About</button><ThemeToggle /><button className="nav-subscribe" onClick={onSubscribe}>Subscribe</button></nav>
  </header>;
}
export function Hero() {
  return <section className="hero">
    <div className="hero-copy">
      <h1>Good things happening<br className="desktop-break" /> close to home.</h1>
      <p>Your community calendar for Merced, Atwater &amp; McSwain.</p>
      <div className="hero-app" id="get-around-town">
        <a className="button app-download" href={appStoreUrl}>Download on the App Store<Icon name="external" size={18} /></a>
        <a className="button app-download" href={googlePlayUrl}>Get it on Google Play<Icon name="external" size={18} /></a>
      </div>
      <p className="app-note">Around Town is free. No ads or account needed.</p>
    </div>
    <img src={`${import.meta.env.BASE_URL}assets/valley.png`} alt="" className="valley-illustration valley-light" />
    <img src={`${import.meta.env.BASE_URL}assets/valley-dark.png`} alt="" className="valley-illustration valley-dark" />
  </section>;
}
export function HolidayLinks({ now }) {
  return <>
    {now < wonderlandEndsAt && <section className="featured-event" aria-labelledby="holiday-feature-title">
      <div>
        <p className="featured-event-label">Featured: McSwain Holiday Lights Show</p>
        <h2 id="holiday-feature-title">Come see us at Moe’s Christmas Wonderland!</h2>
        <p className="featured-event-summary">Join GameChangers AI on Saturday, December 12, from 1 to 4 p.m. at Moe’s Sidekicks in Atwater. We’ll demonstrate our technology and share a preview of what we’ll teach in our 2027 classes.</p>
        <p className="featured-event-summary">Bring a <strong>new, unwrapped toy</strong> and your <strong>whole family gets in free</strong>.</p>
      </div>
      <a className="button" href="/toydrive/#visit">Plan your visit to our house<Icon name="right" size={18} /></a>
    </section>}
    <nav className="holiday-links" aria-label="Hatzer family toy drive and holiday light show">
      <a href="/toydrive/">GameChangers AI Toy Drive &amp; Holiday Lights Show</a>
      <a href="https://kmph.com/news/local/mcswain-home-doubles-as-extravagant-holiday-light-show-and-toy-drive-drop-off-christmas-donation">As seen on the news: FOX26 on the McSwain light show and toy drive</a>
      <a href="/toydrive/#watch">Watch the YouTube videos</a>
      <a href="/toydrive/#request">Vote at the house</a>
    </nav>
  </>;
}
export function SubscribeBand({ onSubscribe }) {
  return <section className="subscribe-band"><h2>Take your town with you.</h2><p>Subscribe once. See new events<br className="wide-rail-break" /> in your calendar.</p><button className="button button-light" onClick={onSubscribe}><Icon name="calendar" />Subscribe to calendar</button></section>;
}
export function Footer({ onAbout, onSubscribe }) {
  return <footer className="site-footer"><div className="footer-project"><a className="footer-logo" href="https://gamechangersai.org/" aria-label="GameChangers AI home"><img src={organizationLogo} alt="GameChangers AI logo" width="64" height="64" loading="lazy" /></a><div className="footer-project-copy"><p className="project-title">A community project from <a href="https://gamechangersai.org/">GameChangers AI<Icon name="external" size={15} /></a></p><p>Using AI to help neighbors discover what’s happening close to home.</p><p className="nonprofit-note">GameChangers AI is a 501(c)(3) nonprofit. <a href="https://gamechangersai.org/about.html">Learn about our mission.</a></p><p className="organizer-note">Sourced locally. Check with organizers for changes.</p></div></div><nav aria-label="Footer navigation"><a href="#events">Events</a><button onClick={onAbout}>About</button><button className="nav-subscribe" onClick={onSubscribe}>Subscribe</button></nav></footer>;
}
