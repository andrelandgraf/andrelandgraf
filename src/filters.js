(() => {
  const bar = document.querySelector(".filters");
  const list = document.querySelector(".filterable");
  if (!bar || !list) return;
  const attr = list.dataset.attr;
  const buttons = bar.querySelectorAll("button");

  function apply(value) {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === value)));
    for (const li of list.querySelectorAll("li")) {
      li.hidden = value !== "all" && li.dataset[attr] !== value;
    }
    for (const group of list.querySelectorAll(".group-block")) {
      group.hidden = !group.querySelector("li:not([hidden])");
    }
    const url = new URL(location.href);
    if (value === "all") url.searchParams.delete("filter");
    else url.searchParams.set("filter", value);
    history.replaceState(null, "", url);
  }

  buttons.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter)));
  const requested = new URLSearchParams(location.search).get("filter");
  if (requested && bar.querySelector(`[data-filter="${CSS.escape(requested)}"]`)) apply(requested);
})();
