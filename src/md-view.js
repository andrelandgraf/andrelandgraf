const button = document.querySelector(".md-bar .copy");
const status = document.querySelector(".md-bar .copy-status");

button.addEventListener("click", async () => {
  try {
    const response = await fetch(button.dataset.src, { headers: { Accept: "text/markdown" } });
    if (!response.ok) throw new Error(`GET ${button.dataset.src} returned ${response.status}`);
    await navigator.clipboard.writeText(await response.text());
    button.textContent = "Copied";
    status.textContent = "Markdown copied to the clipboard";
  } catch (error) {
    button.textContent = "Copy failed";
    status.textContent = "Copying the Markdown failed";
    console.error("Copy Markdown failed", error);
  }
  setTimeout(() => {
    button.textContent = "Copy Markdown";
    status.textContent = "";
  }, 1500);
});
