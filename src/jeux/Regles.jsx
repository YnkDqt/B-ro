/** Règles d'un jeu : le but, trois étapes, puis le détail sourcé et les questions qui fâchent quand on les a. maison : texte écrit par le groupe. */
export function Regles({ modele, maison }) {
  return (
    <div className="regles">
      {maison && <><h2>Nos règles</h2><p className="regles__maison">{maison}</p></>}
      {modele && (
        <>
          <h2>Les règles</h2>
          <p className="fort">{modele.but}</p>
          <ol className="etapes">{modele.etapes.map((e) => <li key={e}>{e}</li>)}</ol>
        </>
      )}
      {modele?.regles && <details><summary>Les règles en détail</summary><dl>{modele.regles.map(([titre, texte]) => <div key={titre}><dt>{titre}</dt><dd>{texte}</dd></div>)}</dl></details>}
      {modele?.litiges?.length > 0 && (
        <>
          <h2>Ça fait débat ?</h2>
          {modele.litiges.map(([question, reponse]) => <details key={question}><summary>{question}</summary><p>{reponse}</p></details>)}
        </>
      )}
      {modele && (
        <p className="discret petit">
          {modele.sources ? <>Résumé avec nos mots. Source : {modele.sources.map(([nom, url], i) => <span key={url}>{i > 0 && ', '}<a href={url} target="_blank" rel="noreferrer">{nom}</a></span>)}.</> : 'L’essentiel, avec nos mots. Votre boîte ou vos habitudes disent autre chose ? Écrivez-le dans vos règles.'}
        </p>
      )}
    </div>
  )
}
