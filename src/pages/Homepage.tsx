import { useState } from "react";

import { useNavigate } from "react-router-dom";
import DebouncedInput from "../components/DebouncedInput";

export function HomePage() {
  const [userName, setUserName] = useState<string>("");
  const [error, setError] = useState<Error | null>(null);
  const navigate = useNavigate();

  const submitHandler = (evt: React.FormEvent<HTMLFormElement>) => {
    evt.preventDefault();
    if (!userName) {
      setError(new Error("Please enter a user name"));
      return;
    }
    navigate(`/${userName}`);
  };

  return (
    <div className="font-mono text-center text-xl mt-20 max-h-100 flex flex-col justify-evenly">
      <h1>Disco</h1>
      <form onSubmit={submitHandler}>
        <div className="mx-auto mt-10 flex w-full max-w-xs flex-col items-stretch px-4">
          <DebouncedInput
            onChange={(e) => {
              setError(null);
              setUserName(e);
            }}
            debounce={0}
            value={userName}
            className={`w-full p-4 text-lg shadow border-2 border-block ${
              error && "border-red-400"
            } font-mono`}
            placeholder="username"
            error={error}
          />
          <label className="mt-2 text-left text-xs text-gray-500">
            Enter A Discogs Username
          </label>
          <img
            src="/vinyl.svg"
            alt="discogs logo"
            className="mx-auto my-10 h-40 w-40 animate-spin-slow"
          />
          <button
            type="submit"
            className="mt-2 rounded bg-green-200 p-5 text-center font-mono text-xl hover:bg-green-300"
          >
            submit
          </button>
        </div>
      </form>
    </div>
  );
}
