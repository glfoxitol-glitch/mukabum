import Frame from './Frame';

const TOP_CLASSE = [
  { pos: 1, classe: 'DK', code: 'dk', name: 'IronFistDK', points: 15420 },
  { pos: 2, classe: 'DW', code: 'dw', name: 'ArcaneMyst', points: 14890 },
  { pos: 3, classe: 'Elf', code: 'fe', name: 'SilverArrow', points: 13760 },
  { pos: 4, classe: 'MG', code: 'mg', name: 'ChaosBlade', points: 16230 },
  { pos: 5, classe: 'DL', code: 'dl', name: 'ShadowLord', points: 12980 },
  { pos: 6, classe: 'Summoner', code: 'su', name: 'NecroQueen', points: 11540 },
  { pos: 7, classe: 'RF', code: 'rf', name: 'FistOfFury', points: 10870 },
  { pos: 8, classe: 'Grow Lancer', code: 'gl', name: 'WarBringer', points: 17650 },
];

const MAX_POINTS = Math.max(...TOP_CLASSE.map((c) => c.points));

export default function TopClasseMUFC() {
  return (
    <Frame glow="crimson" hoverable className="rank-card">
      <div className="rank-card-title rune">🏆 MUFC - Top por Classe</div>
      {TOP_CLASSE.map((c) => (
        <div className={`rank-row classe ${c.pos === 1 ? 'top' : ''}`} key={c.pos}>
          <div className="rank-row-top">
            <div className="rank-left">
              <span className={`rank-pos ${c.pos === 1 ? 'gold' : ''}`}>#{c.pos}</span>
              <img className="rank-class-icon" src={`/images/classes/${c.code}.png`} alt={c.classe} width={30} height={30} />
              <div>
                <div className="rank-name">{c.name}</div>
                <div className="rank-class">{c.classe}</div>
              </div>
            </div>
            <span className="rank-value mono">{c.points.toLocaleString('pt-BR')}</span>
          </div>
          <div className="rank-progress-track">
            <div className="rank-progress-fill" style={{ width: `${(c.points / MAX_POINTS) * 100}%` }} />
          </div>
        </div>
      ))}
    </Frame>
  );
}
