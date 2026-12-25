(() => {
  const isOwner = () => {
    try {
      return Boolean(localStorage.getItem("gems_token"));
    } catch {
      return false;
    }
  };
  const beforeSend = (event) => (isOwner() ? null : { ...event, url: event.url.split(/[?#]/)[0] });
  window.vaq = [["beforeSend", beforeSend]];
  window.siq = [["beforeSend", beforeSend]];
})();
