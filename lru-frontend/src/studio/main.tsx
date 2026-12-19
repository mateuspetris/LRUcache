import { createRoot } from 'react-dom/client'
import { HeroStudio } from './HeroStudio'

/**
 * Entry point of studio.html (development only): renders the hero image studio
 * instead of the site.
 */
createRoot(document.getElementById('root')!).render(<HeroStudio />)
