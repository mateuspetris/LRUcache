import { Reveal } from '../Reveal'

/**
 * Static text introducing what a cache is and how the LRU eviction policy chooses what leaves.
 */
export function IntroSection() {
    return (
        <section id="intro" className="section intro">
            <Reveal>
                <p className="label">introdução</p>
                <p className="lede">
                    Um cache guarda poucas coisas, perto de quem precisa delas.
                    Quando enche, alguém tem que sair.
                </p>
                <p className="body">
                    A política <em>Least Recently Used</em> escolhe quem sai pelo tempo:
                    toda entrada usada volta para o início da fila, e a que ficou mais
                    tempo esquecida, no fim, é a primeira a ser descartada.
                </p>
            </Reveal>
        </section>
    )
}
