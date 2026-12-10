import { useState } from "react";
import { CorePromise } from "./CorePromise";
import { FeaturesSection } from "./FeaturesSection";
import { FinalCTA } from "./FinalCTA";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { InfoModal, type ModalType } from "./InfoModal";
import { Navbar } from "./Navbar";
import { ProductShowcase } from "./ProductShowcase";

interface LandingPageProps {
  onLaunchApp: () => void;
  onSignIn: () => void;
  isSignedIn?: boolean;
}

export function LandingPage({
  onLaunchApp,
  onSignIn,
  isSignedIn = false,
}: LandingPageProps) {
  const [modalType, setModalType] = useState<ModalType>(null);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B1B36]">
      <Navbar
        onOpenAbout={() => setModalType("about")}
        onLaunchApp={onLaunchApp}
        onSignIn={onSignIn}
        isSignedIn={isSignedIn}
      />

      <main className="flex-1">
        <Hero onLaunchApp={onLaunchApp} />
        <CorePromise />
        <FeaturesSection onLaunchApp={onLaunchApp} />
        <HowItWorks />
        <ProductShowcase />
        <FinalCTA onLaunchApp={onLaunchApp} />
      </main>

      <Footer
        onOpenModal={(type) => setModalType(type)}
        onLaunchApp={onLaunchApp}
      />

      <InfoModal
        modalType={modalType}
        onClose={() => setModalType(null)}
        onLaunchApp={onLaunchApp}
      />
    </div>
  );
}
