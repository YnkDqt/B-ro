/** Règles d'un jeu : le but, l'essentiel, les questions qui fâchent, les sources. maison : texte écrit par le groupe. */
export function Regles({ modele, maison }) {
  return (
    <div className="regles">
      {maison && <><h2>Nos règles</h2><p className="regles__maison">{maison}</p></>}
      {modele?.but && <p className="fort">{modele.but}</p>}
      {modele?.regles && <dl>{modele.regles.map(([titre, texte]) => <div key={titre}><dt>{titre}</dt><dd>{texte}</dd></div>)}</dl>}
      {modele?.litiges?.length > 0 && (
        <>
          <h2>Ça fait débat ?</h2>
          {modele.litiges.map(([question, reponse]) => <details key={question}><summary>{question}</summary><p>{reponse}</p></details>)}
        </>
      )}
      {modele?.sources && <p className="discret petit">Résumé avec nos mots. Source : {modele.sources.map(([nom, url], i) => <span key={url}>{i > 0 && ', '}<a href={url} target="_blank" rel="noreferrer">{nom}</a></span>)}.</p>}
    </div>
  )
}
