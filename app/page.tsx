import { Header } from "@/components/header"
import { HeroSection } from "@/components/hero-section"
import { ProjectsSection } from "@/components/projects-section"
import { AchievementsSection } from "@/components/achievements-section"
import { AboutSection } from "@/components/about-section"
import { ContactSection } from "@/components/contact-section"
import { Footer } from "@/components/footer"
import { AvatarCompanion } from "@/components/avatar-companion"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" className="portfolio-layout">
        <div className="portfolio-content">
        <HeroSection />
        <ProjectsSection />
        <AboutSection />
        <AchievementsSection />
        <ContactSection />
        </div>
        <AvatarCompanion />
      </main>
      <Footer />
    </div>
  )
}
