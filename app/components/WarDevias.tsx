import Frame from './Frame';

export default function WarDevias() {
  return (
    <Frame glow="crimson" hoverable className="war-card">
      <div className="war-eyebrow rune">⚔️ War Devias</div>
      <div className="war-champion">
        <div className="war-champion-icon">🏆</div>
        <div>
          <div className="war-guild-name">Legacy</div>
          <div className="war-guild-sub">Guild campeã</div>
        </div>
      </div>
      <div className="war-status rune">Em breve</div>
    </Frame>
  );
}
