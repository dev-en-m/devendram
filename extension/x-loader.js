import(chrome.runtime.getURL("x.js")).then(({ handleClick }) => {
  document.addEventListener("click", (event) => handleClick(event, (message) => chrome.runtime.sendMessage(message)), true);
});
