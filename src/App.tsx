import { useEffect, useState } from 'react';
import { SECTION_ANCHORS } from './data/projectData';
import { ThemeProvider } from './context/ThemeContext';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { FloatingHUD } from './components/FloatingHUD';
import { HeroSection } from './components/HeroSection';
import { SpatialScrollJourney } from './components/SpatialScrollJourney';
import { Model3DSection } from './components/Model3DSection';
import { FloorplansSection } from './components/FloorplansSection';
import { GalleryAndMaterials } from './components/GalleryAndMaterials';
import { MetricsAndFooter } from './components/MetricsAndFooter';

export default function App() {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');

  useEffect(() => {
    const ids = SECTION_ANCHORS.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0 && visible[0].target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -45% 0px',
        threshold: [0.05, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] relative transition-colors duration-300">
        {!preloaderDone && <Preloader onComplete={() => setPreloaderDone(true)} />}

        <CustomCursor />
        <FloatingHUD activeSection={activeSection} />

        <main>
          <HeroSection />
          <SpatialScrollJourney />
          <Model3DSection />
          <FloorplansSection />
          <GalleryAndMaterials />
          <MetricsAndFooter />
        </main>
      </div>
    </ThemeProvider>
  );
}
