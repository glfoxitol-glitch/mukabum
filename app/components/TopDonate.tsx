import Frame from './Frame';

const TOP_DONATE = [
  { pos: 1, name: 'Bruce', value: 1200 },
  { pos: 2, name: 'Jhennifer', value: 850 },
  { pos: 3, name: 'LuisADM', value: 600 },
  { pos: 4, name: 'SUMM', value: 450 },
  { pos: 5, name: 'KmmR', value: 300 },
];

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const MEDAL_COLOR: Record<number, string> = {
  1: 'gold',
  2: 'silver',
  3: 'bronze',
};

function TrophyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 3h12v2h2.5a1 1 0 0 1 1 1v1.5c0 2.3-1.7 4.2-4 4.6-.7 1.6-2.1 2.8-3.8 3.2V18h2.3a1 1 0 0 1 1 1v1H8v-1a1 1 0 0 1 1-1h2.3v-2.7c-1.7-.4-3.1-1.6-3.8-3.2-2.3-.4-4-2.3-4-4.6V6a1 1 0 0 1 1-1H6V3Zm0 4H4.5v.5c0 1.1.7 2 1.8 2.3A8.6 8.6 0 0 1 6 7Zm12 0a8.6 8.6 0 0 1-.3 2.8c1.1-.3 1.8-1.2 1.8-2.3V7H18Z" />
    </svg>
  );
}

function MedalIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M8.5 2h7l-2.6 6.3 2 1.6-2.9 6.6-2-1.5-2 1.5-2.9-6.6 2-1.6L8.5 2Z" opacity=".55" />
      <circle cx="12" cy="15.5" r="6" />
      <circle cx="12" cy="15.5" r="3.4" fill="rgba(0,0,0,.25)" />
    </svg>
  );
}

export default function TopDonate() {
  return (
    <Frame glow="gold" hoverable className="rank-card">
      <div className="rank-card-title rune">💰 Top Doadores</div>
      {TOP_DONATE.map((d) => (
        <div className={`rank-row ${d.pos === 1 ? 'top' : ''}`} key={d.pos}>
          <div className="rank-left">
            {d.pos <= 3 ? (
              <span className={`rank-medal ${MEDAL_COLOR[d.pos]}`}>
                {d.pos === 1 ? <TrophyIcon /> : <MedalIcon />}
              </span>
            ) : (
              <span className="rank-pos">#{d.pos}</span>
            )}
            <div className="rank-name">{d.name}</div>
          </div>
          <span className="rank-value mono">{brl.format(d.value)}</span>
        </div>
      ))}
    </Frame>
  );
}
