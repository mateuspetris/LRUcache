import { Signature } from './Signature'

const PROFILE = 'https://github.com/mateuspetris'
const REPOSITORY = 'https://github.com/mateuspetris/LRUcache'

export function Footer() {
    return (
        <footer className="footer">
            <Signature label="Mateus Petris" />
            <p className="footer-links">
                <a href={PROFILE} target="_blank" rel="noreferrer">github</a>
                <a href={REPOSITORY} target="_blank" rel="noreferrer">código</a>
                <span>2026</span>
            </p>
        </footer>
    )
}
