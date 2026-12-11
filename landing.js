const loadButton = document.querySelector("#load-prototype");
const shell = document.querySelector("#prototype-shell");

loadButton.addEventListener("click", () => {
  const frame = document.createElement("iframe");
  frame.title = "Demo tương tác tìm chỗ ở trên SiVi";
  frame.src = "demo.html";
  frame.addEventListener("load", () => {
    const content = frame.contentDocument?.querySelector("main");
    if (!content) return;

    const fitContent = () => {
      frame.style.height = `${Math.ceil(content.getBoundingClientRect().height)}px`;
    };
    fitContent();
    new ResizeObserver(fitContent).observe(content);
    frame.focus();
  }, { once: true });
  shell.replaceChildren(frame);
});
