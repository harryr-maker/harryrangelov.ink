const branchPath = `M45 0 L61 12 L40 24 L63 38 L39 53 L60 68 L42 84 L51 100
  M53 6 L8 2.8 M61 12 L106 7.5 M40 24 L-7 20 M63 38 L105 33
  M39 53 L-8 48.5 M60 68 L108 62.8 M42 84 L-5 79.5 M47.0625 93 L97 89
  M83.5 9.75 L90 7.5 M16.5 22 L12 19.8 M84 35.5 L94 35.8
  M15.5 50.75 L7 51.1 M84 65.4 L91 63 M18.5 81.75 L9 82.1`;
const bendHeights = [0, 12, 24, 38, 53, 68, 84, 100];
const bendOffsets = [
  [0, -1, 1, 0, -1, 1, 0, 0],
  [0, 1, 0, -1, 1, -1, 0, 0],
  [0, 0, -1, 1, 0, 1, -1, 0],
  [0, -1, 0, 1, -1, 0, 1, 0],
  [0, 1, -1, 0, 1, 0, -1, 0],
];

function shiftedBendHeight(height, offsets) {
  const end = bendHeights.findIndex((bend, index) => index > 0 && bend >= height);
  const start = end - 1;
  const fraction = (height - bendHeights[start]) / (bendHeights[end] - bendHeights[start]);
  return height + offsets[start] + fraction * (offsets[end] - offsets[start]);
}

function createDecorativeBranch(heading, index) {
  const slot = document.createElement('div');
  slot.className = 'branch-slot';
  slot.innerHTML = `<svg class="branch-line" viewBox="-12 0 124 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="${branchPath.replace(/([ML]-?[\d.]+ )([\d.]+)/g, (_, x, y) =>
      x + shiftedBendHeight(Number(y), bendOffsets[index]).toFixed(3))}"
      fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
      stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </svg>
  <span class="branch-leaf" aria-hidden="true"></span>
  <span class="branch-leaf" aria-hidden="true"></span>
  <span class="branch-leaf" aria-hidden="true"></span>
  <span class="branch-leaf" aria-hidden="true"></span>`;
  function shakeBranch() {
    if (slot.hasAttribute('data-shaking')) {
      slot.removeAttribute('data-shaking');
      void slot.offsetWidth;
    }
    slot.setAttribute('data-shaking', '');
  }
  heading.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') shakeBranch();
  });
  const phone = matchMedia('(max-width: 44rem)');
  const isMobileRow = () => phone.matches && slot.closest('.mobile-branch-row');
  heading.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' && isMobileRow()) shakeBranch();
  });
  slot.addEventListener('click', () => {
    if (!isMobileRow()) return;
    shakeBranch();
    heading.click();
  });
  slot.addEventListener('animationend', (event) => {
    if (event.target.matches('.branch-leaf:last-of-type')) slot.removeAttribute('data-shaking');
  });
  return slot;
}

document.querySelectorAll(".teaching-index .branch-heading").forEach((heading, index) => {
  const branch = createDecorativeBranch(heading, index);
  branch.setAttribute("aria-hidden", "true");
  heading.after(branch);
});

document.addEventListener('click', (event) => {
  const row = event.target;
  if (!matchMedia('(max-width: 44rem)').matches || !row.matches('.mobile-branch-row')) return;
  const heading = row.querySelector(':scope > .branch-heading');
  if (event.clientY <= heading.getBoundingClientRect().bottom) {
    row.querySelector(':scope > .branch-slot')?.click();
  }
});
