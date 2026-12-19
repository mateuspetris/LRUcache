import { useEffect } from 'react'
import { cacheCommands } from './store/cacheCommands.js'
import { HeroSection } from './interface/sections/HeroSection'
import { IntroSection } from './interface/sections/IntroSection'
import { DemoSection } from './interface/sections/DemoSection'
import { PlaygroundSection } from './interface/sections/PlaygroundSection'
import { StructureSection } from './interface/sections/StructureSection'
import { SectionNav } from './interface/SectionNav'
import { Footer } from './interface/footer/Footer'

/**
 * Root of the single-page, free-scrolling editorial layout. Sections are
 * independent of each other; the playground and the internal-structure diagram
 * both read the same store, so they always show the visitor's session state.
 */
function App() {
  /**
   * Fetch the visitor's current cache state once on mount, so the playground
   * and the diagram start from what the backend already holds for this session.
   */
  useEffect(() => {
    cacheCommands.load()
  }, [])

  return (
    <>
    <main>
      <SectionNav />
      <HeroSection />
      <IntroSection />
      <DemoSection />
      <PlaygroundSection />
      <StructureSection />
    </main>
    <Footer />
    </>
  )
}

export default App
