import { useState } from "react";

export const PasswordInput = (props) => {
  const [shown, setShown] = useState(false);
  return (
    <div className="password">
      <input {...props} className="input" type={shown ? "text" : "password"} />
      <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
    </div>
  );
};
