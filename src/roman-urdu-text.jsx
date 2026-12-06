import { romanizeJalandhary } from './roman-urdu.js';

export function RomanUrduText({ urdu }) {
  const roman = romanizeJalandhary(urdu);

  return (
    <p className="roman-urdu" dir="ltr">
      <span className="roman-urdu-label">Roman Urdu</span>
      {roman ? <span lang="ur-Latn">{roman}</span> : 'Unavailable for this ayah.'}
    </p>
  );
}
