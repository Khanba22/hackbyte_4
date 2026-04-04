import React from 'react';
import HomeHero from '@/components/home/hero';
import WorkflowSection from '@/components/home/WorkflowSection';
import FeaturesSection from '@/components/home/FeaturesSection';
import CTASection from '@/components/home/CTASection';
import Footer from '@/components/home/Footer';
import Header from '@/components/home/Header';

const Home: React.FC = () => {
  return (
    <div className="bg-gradient-to-b from-gray-900 via-gray-900 to-black text-white">
      <Header />
      <main>
        <HomeHero />
        <WorkflowSection />
        <FeaturesSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Home;