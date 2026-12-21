import './homepage/homepage.css';
import Navbar from './homepage/Navbar.jsx';
import HeroSection from './homepage/HeroSection.jsx';
import JourneySection from './homepage/JourneySection.jsx';
import AIFeaturesSection from './homepage/AIFeaturesSection.jsx';
import HowItWorksSection from './homepage/HowItWorksSection.jsx';
import PortalSection from './homepage/PortalSection.jsx';
import Footer from './homepage/Footer.jsx';

export default function HomePage() {
  return (
    <div className="hp-root min-h-screen">
      <Navbar />
      <main>
        <HeroSection />
        <JourneySection />
        <AIFeaturesSection />
        <HowItWorksSection />
        <PortalSection />
      </main>
      <Footer />
    </div>
  );
}
