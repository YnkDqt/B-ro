/** Le tableau tour par tour d'une partie. noms : un par camp ; lignes, titre : voir deroule(). */
export function Deroule({ titre, lignes, noms }) {
  return (
    <div className="defile">
      <table className="tableau tableau--deroule">
        <thead><tr><th scope="col">{titre}</th>{noms.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={l.titre}>
              <th scope="row">{l.titre}</th>
              {l.cases.map((c, i) => <td key={noms[i]}>{c && <><b>{c.gros}</b>{c.mot && <span className="discret"> {c.mot}</span>}{c.petit && <small>{c.petit}</small>}</>}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
