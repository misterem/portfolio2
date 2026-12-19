import ratings from "./emoji-ratings.json" with { type: "json" };

/** For each emoji, how many reviews that used it gave 1, 2, 3, 4 and 5 stars. */
const COUNTS = ratings as Record<string, number[]>;
const LIMIT = 10;

/** Averages how reviews with each emoji were rated. `share` is for 1 to 5 stars. */
export function predict(picked: string[]): { stars: number; share: number[] } {
  const share = [0, 0, 0, 0, 0];
  for (const emoji of picked) {
    const counts = COUNTS[emoji];
    const total = counts.reduce((a, b) => a + b);
    counts.forEach((n, i) => (share[i] += n / total / picked.length));
  }
  return { stars: share.reduce((sum, s, i) => sum + s * (i + 1), 0), share };
}

const MARKUP = `
<div class="rate">
  <div>
    <h3>Review a movie in emojis</h3>
    <p>The model from the report predicts how many stars you'd give it.</p>
  </div>
  <div class="review"></div>
  <div class="score">
    <div>
      <div class="stars" aria-hidden="true">★★★★★<b>★★★★★</b></div>
      <div class="num" role="status"></div>
    </div>
    <div class="bars"></div>
  </div>
  <div class="pal"></div>
</div>`;

function button(text: string, label: string, onClick: () => void) {
  const el = document.createElement("button");
  el.textContent = text;
  el.setAttribute("aria-label", label);
  el.addEventListener("click", onClick);
  return el;
}

export function mount(stage: HTMLElement): () => void {
  stage.innerHTML = MARKUP;
  const find = (selector: string) =>
    stage.querySelector<HTMLElement>(selector)!;
  const review = find(".review");
  const bars = find(".bars");
  let picked: string[] = [];

  function set(next: string[]) {
    picked = next;
    draw();
  }

  /** The pressed button is redrawn, so give keyboard users a nearby one. */
  function refocus() {
    (review.querySelector("button") ?? find(".pal button")).focus();
  }

  function draw() {
    const { stars, share } = predict(picked);
    find(".stars b").style.width = `${(stars / 5) * 100}%`;
    find(".num").textContent = picked.length
      ? `${stars.toFixed(1)} out of 5 stars`
      : "No prediction yet";

    if (picked.length) {
      const clear = button("Clear", "Clear", () => {
        set([]);
        refocus();
      });
      clear.className = "pb clr";
      review.replaceChildren(
        ...picked.map((emoji, i) =>
          button(emoji, `Remove ${emoji}`, () => {
            set(picked.filter((_, k) => k !== i));
            refocus();
          }),
        ),
        clear,
      );
    } else {
      const hint = document.createElement("i");
      hint.textContent = "Choose emojis below";
      review.replaceChildren(hint);
    }

    bars.innerHTML = [5, 4, 3, 2, 1]
      .map((n) => {
        const percent = share[n - 1] * 100;
        return `<div>${n} star${n > 1 ? "s" : ""}<span><b style="width:${percent}%"></b></span>${Math.round(percent)}%</div>`;
      })
      .join("");
  }

  find(".pal").append(
    ...Object.keys(COUNTS).map((emoji) =>
      button(emoji, `Add ${emoji}`, () => {
        if (picked.length < LIMIT) set([...picked, emoji]);
      }),
    ),
  );
  draw();
  return () => {};
}
