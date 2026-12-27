import { Link } from 'react-router-dom';
import { getInitials, splitList } from '../../utils/format.js';

const MAX_SKILLS = 5;

/** One developer in the directory / recommendations. */
export default function DeveloperCard({ developer, highlightReasons = false }) {
  const skills = splitList(developer.techStack);
  const shared = new Set(developer.sharedSkills.map((s) => s.toLowerCase()));
  const shown = skills.slice(0, MAX_SKILLS);
  const hidden = skills.length - shown.length;

  return (
    <article className="dev-card">
      <div className="dev-card-top">
        <Link to={`/profile/${developer.id}`} className="dev-avatar" aria-label={`${developer.fullName}'s profile`}>
          {developer.profileImage ? (
            <img src={developer.profileImage} alt="" loading="lazy" />
          ) : (
            getInitials(developer.fullName)
          )}
        </Link>

        <div className="dev-identity">
          <Link to={`/profile/${developer.id}`} className="dev-name">
            {developer.fullName}
          </Link>
          <span className="dev-username">@{developer.username}</span>
        </div>

        {developer.matchPercent !== null && (
          <span className="dev-match" title="How well this developer fits your skills and projects">
            {developer.matchPercent}% match
          </span>
        )}
      </div>

      <p className={`dev-bio${developer.bio ? '' : ' dev-bio-empty'}`}>
        {developer.bio || 'No bio added yet.'}
      </p>

      {shown.length > 0 && (
        <div className="dev-skills">
          {shown.map((skill) => (
            <span key={skill} className={`dev-skill${shared.has(skill.toLowerCase()) ? ' dev-skill-shared' : ''}`}>
              {skill}
            </span>
          ))}
          {hidden > 0 && <span className="dev-skill dev-skill-more">+{hidden}</span>}
        </div>
      )}

      {highlightReasons && developer.reasons.length > 0 && (
        <ul className="dev-reasons">
          {developer.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      <div className="dev-card-footer">
        <div className="dev-stats">
          <span title="Posts">📝 {developer.postCount}</span>
          <span title="Likes received">❤️ {developer.likesReceived}</span>
        </div>

        <div className="dev-actions">
          {developer.connection === 'PENDING' && <span className="dev-badge">Request pending</span>}
          {developer.connection === 'ACCEPTED' && (
            <Link
              to={`/chat/${developer.id}?username=${encodeURIComponent(developer.username)}`}
              className="dev-btn dev-btn-secondary"
            >
              💬 Chat
            </Link>
          )}
          <Link to={`/profile/${developer.id}`} className="dev-btn dev-btn-primary">
            View profile
          </Link>
        </div>
      </div>
    </article>
  );
}
