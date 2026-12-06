import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const compactSceneQuery = '(max-width: 700px)';

export function mountMotion(root) {
  const stage = root.querySelector('[data-scene]');
  const controls = stage.closest('[data-scene-controls]');
  const form = root.querySelector('[data-account-form]');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const compact = matchMedia(compactSceneQuery);
  const events = new AbortController();
  const options = { signal: events.signal };
  const pose = { x: 0, y: 0, intro: -0.32, depth: 0 };
  const lifts = new Map();
  let scene;
  let retired = false;
  let fieldFocused = false;
  const previousPose = { ...pose };

  function update() {
    if (pose.x === previousPose.x && pose.y === previousPose.y
      && pose.intro === previousPose.intro && pose.depth === previousPose.depth) return;
    Object.assign(previousPose, pose);
    scene?.invalidate();
  }

  const scope = gsap.context(() => {
    const entering = root.querySelectorAll('[data-enter]');
    if (entering.length) {
      gsap.from(entering, {
        y: 10,
        duration: 0.65,
        stagger: 0.07,
        ease: 'power3.out'
      });
    }
    for (const panel of root.querySelectorAll('[data-reveal]')) {
      if (panel.getBoundingClientRect().top >= window.innerHeight) {
        gsap.from(panel, {
          y: 15,
          opacity: 0.84,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: { trigger: panel, start: 'top 95%', once: true }
        });
      }
    }
  }, root);

  const pitch = gsap.quickTo(pose, 'x', { duration: 0.75, ease: 'expo.out', onUpdate: update });
  const yaw = gsap.quickTo(pose, 'y', { duration: 0.75, ease: 'expo.out', onUpdate: update });
  const depth = gsap.quickTo(pose, 'depth', { duration: 0.5, ease: 'power3.out', onUpdate: update });
  let settle;

  function move(event) {
    if (!finePointer.matches || compact.matches || event.pointerType === 'touch') return;
    const bounds = controls.getBoundingClientRect();
    pitch((0.5 - (event.clientY - bounds.top) / bounds.height) * 0.19);
    yaw(((event.clientX - bounds.left) / bounds.width - 0.5) * 0.32);
  }

  function resetPointer() {
    pitch(0);
    yaw(0);
  }

  function lift(event) {
    if (event.type === 'pointerover' && (!finePointer.matches || event.pointerType === 'touch')) return;
    const card = event.target.closest('[data-lift]');
    if (!card || card.contains(event.relatedTarget)) return;
    const raised = event.type === 'pointerover';
    if (!raised && !lifts.has(card)) return;
    lifts.get(card)?.kill();
    lifts.set(card, gsap.to(card, {
      y: raised ? -3 : 0,
      duration: 0.28,
      ease: 'power3.out',
      onComplete: () => {
        if (!raised) {
          card.style.removeProperty('transform');
          lifts.delete(card);
        }
      }
    }));
  }

  function updateFocus(event) {
    const target = event?.type === 'focusout' ? event.relatedTarget : document.activeElement;
    const focused = !compact.matches && target instanceof HTMLInputElement && form.contains(target);
    if (focused === fieldFocused) return;
    fieldFocused = focused;
    depth(fieldFocused ? 0.3 : 0);
  }

  function retire() {
    if (retired) return;
    retired = true;
    events.abort();
    for (const [card, tween] of lifts) {
      tween.kill();
      card.style.removeProperty('transform');
    }
    lifts.clear();
    pitch.tween.kill();
    yaw.tween.kill();
    depth.tween.kill();
    settle?.kill();
    scope.revert();
    scene?.dispose();
  }

  root.addEventListener('pointerover', lift, options);
  root.addEventListener('pointerout', lift, options);
  controls.addEventListener('pointermove', move, options);
  controls.addEventListener('pointerleave', resetPointer, options);
  finePointer.addEventListener('change', resetPointer, options);
  compact.addEventListener('change', resetPointer, options);
  if (form) {
    form.addEventListener('focusin', updateFocus, options);
    form.addEventListener('focusout', updateFocus, options);
    compact.addEventListener('change', updateFocus, options);
    updateFocus();
  }

  import('./scene.js')
    .then(({ mountScene }) => {
      if (retired) return;
      scene = mountScene(stage, { pose, compact, onFailure: retire });
      if (!scene) {
        retire();
        return;
      }
      settle = gsap.to(pose, { intro: 0, duration: 0.9, ease: 'power3.out', onUpdate: update });
    })
    .catch(retire);

  return retire;
}

