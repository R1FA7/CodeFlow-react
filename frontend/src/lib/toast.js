let listener = () => {};
let id = 0;

export const subscribe = (fn) => {
  listener = fn;
  return () => { listener = () => {}; };
};

const show = (tone) => (text) => listener({ id: ++id, tone, text });

export const toast = {
  good: show("good"),
  bad: (error) => show("bad")(typeof error === "string" ? error : error?.message || "Something went wrong. Try again."),
};
