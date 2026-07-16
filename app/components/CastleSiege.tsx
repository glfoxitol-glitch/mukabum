import Frame from './Frame';

export default function CastleSiege() {
  return (
    <Frame glow="gold" hoverable className="siege-card">
      <div className="siege-icon">🏰</div>
      <div className="siege-body">
        <div className="siege-eyebrow rune">👑 Castle Siege</div>
        <h3 className="siege-guild">Legacy</h3>
        <div className="siege-stats">
          <div>
            <div className="siege-stat-label">GM</div>
            <div className="siege-stat-value mono">LuisADM</div>
          </div>
          <div>
            <div className="siege-stat-label">No poder há</div>
            <div className="siege-stat-value mono">3 semanas</div>
          </div>
        </div>
      </div>
    </Frame>
  );
}
