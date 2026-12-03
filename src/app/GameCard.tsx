import type { GameMeta } from '../registry';
import { href } from './router';
import { t } from './strings';

export function GameCard({ game, best, featured = false }: { game: GameMeta; best: number; featured?: boolean }) {
  return (
    <article className={`game-card${featured ? ' featured' : ''}`}>
      <a className="card-link" href={href.play(game.id)} aria-label={`${t.play} ${game.title}`}>
        <div className="preview">{game.preview}</div>
        <div className="card-body">
          {featured && <p className="eyebrow">{t.gameOfTheDay}</p>}
          <h3>{game.title}</h3>
          <p>{game.description}</p>
          <p className="controls-hint">
            <span className="sr-only">{t.touch}: </span>
            <span aria-hidden="true">👆 </span>
            {game.controls.touch}
            <br />
            <span className="sr-only">{t.keyboard}: </span>
            <span aria-hidden="true">⌨️ </span>
            {game.controls.keyboard}
          </p>
          <div className="card-footer">
            <span className="muted small">{best > 0 ? `${t.best}: ${best}` : ' '}</span>
            <span className="btn btn-accent" aria-hidden="true">
              {featured ? t.playNow : t.play}
            </span>
          </div>
        </div>
      </a>
    </article>
  );
}
