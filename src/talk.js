const button = document.querySelector(".player .play");

button?.addEventListener("click", () => {
  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube-nocookie.com/embed/${button.dataset.youtubeId}?autoplay=1`;
  iframe.title = button.getAttribute("aria-label").replace(/^Play /, "");
  iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  iframe.allowFullscreen = true;
  button.replaceWith(iframe);
  iframe.focus();
});
